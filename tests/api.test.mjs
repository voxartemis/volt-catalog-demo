import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
// Execute the real route handlers and migration SQL against SQLite in memory.
// This small adapter models the D1 prepare/bind/first/batch surface; Cloudflare
// runtime behavior is additionally checked through the running browser demo.
const sqlite = new DatabaseSync(":memory:");
sqlite.exec("PRAGMA foreign_keys = ON");
for (const f of readdirSync(new URL("../drizzle/", import.meta.url))
  .filter((f) => f.endsWith(".sql"))
  .sort())
  sqlite.exec(
    readFileSync(new URL(`../drizzle/${f}`, import.meta.url), "utf8"),
  );
class Statement {
  constructor(sql, params = []) {
    this.sql = sql;
    this.params = params;
  }
  bind(...params) {
    return new Statement(this.sql, params);
  }
  first() {
    return Promise.resolve(
      sqlite.prepare(this.sql).get(...this.params) || null,
    );
  }
  execute() {
    const stmt = sqlite.prepare(this.sql);
    if (/^\s*SELECT/i.test(this.sql))
      return { results: stmt.all(...this.params) };
    stmt.run(...this.params);
    return { results: [] };
  }
}
const db = {
  prepare: (sql) => new Statement(sql),
  batch(statements) {
    sqlite.exec("BEGIN");
    try {
      const result = statements.map((s) => s.execute());
      sqlite.exec("COMMIT");
      return Promise.resolve(result);
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  },
};
globalThis.__voltTestEnv = { DB: db };
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "cloudflare:workers")
      return {
        url: "data:text/javascript,export const env=globalThis.__voltTestEnv",
        shortCircuit: true,
      };
    return next(specifier, context);
  },
});
const handlers = await import("../app/api/leads/route.ts");
const base = "https://volt.example";
async function call(cookie, method = "GET", body, origin = base) {
  return handlers[method](
    new Request(`${base}/api/leads`, {
      method,
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    }),
  );
}
async function session() {
  const res = await call();
  assert.equal(res.status, 200);
  assert.match(res.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/);
  assert.match(res.headers.get("set-cookie"), /Secure/);
  return res.headers.get("set-cookie").split(";")[0];
}
const valid = () => ({
  productId: "v100",
  kind: "quote",
  name: "Мария",
  contact: "demo@example.com",
  consent: true,
  requestKey: randomUUID(),
});
test("API: concurrent retries create one lead and one notification; sessions remain isolated", async () => {
  const a = await session(),
    b = await session();
  const body = valid();
  const responses = await Promise.all(
    Array.from({ length: 4 }, () => call(a, "POST", body)),
  );
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 200, 200, 201]);
  const ids = await Promise.all(responses.map((r) => r.json()));
  assert.equal(new Set(ids.map((v) => v.id)).size, 1);
  const journal = await (await call(a)).json();
  assert.equal(journal.leads.length, 1);
  assert.equal(journal.notifications.length, 1);
  assert.equal(journal.notifications[0].leadId, journal.leads[0].id);
  assert.equal(journal.leads[0].product, "v100");
  assert.equal((await (await call(b)).json()).leads.length, 0);
  assert.equal(
    (await call(a, "POST", { ...body, productId: "v50" })).status,
    409,
  );
  await call(b, "DELETE");
  assert.equal((await (await call(a)).json()).leads.length, 1);
  await call(a, "DELETE");
  const empty = await (await call(a)).json();
  assert.equal(empty.leads.length, 0);
  assert.equal(empty.notifications.length, 0);
});
test("API: rejects real contacts, missing consent, missing session and cross-origin writes", async () => {
  const cookie = await session();
  assert.equal((await call("", "POST", valid())).status, 401);
  assert.equal(
    (await call(cookie, "POST", valid(), "https://unrelated.example")).status,
    403,
  );
  assert.equal(
    (await call(cookie, "DELETE", undefined, "https://unrelated.example"))
      .status,
    403,
  );
  assert.equal(
    (await call(cookie, "POST", { ...valid(), contact: "actual@domain.test" }))
      .status,
    400,
  );
  assert.equal(
    (await call(cookie, "POST", { ...valid(), consent: false })).status,
    400,
  );
  assert.equal(
    (
      await call(cookie, "POST", {
        ...valid(),
        kind: "callback",
        contact: "+7 (000) 000-00-00",
      })
    ).status,
    201,
  );
  assert.equal(
    (await (await call(cookie)).json()).leads[0].contact,
    "+70000000000",
  );
});
test("API: per-session cap is enforced and existing requests can be retried at the cap", async () => {
  const cookie = await session(),
    first = valid();
  for (let i = 0; i < 25; i++)
    assert.equal(
      (await call(cookie, "POST", i === 0 ? first : valid())).status,
      201,
    );
  assert.equal((await call(cookie, "POST", valid())).status, 429);
  assert.equal((await call(cookie, "POST", first)).status, 200);
  assert.equal((await (await call(cookie)).json()).notifications.length, 25);
});
test("API: expired data is removed on the next request", async () => {
  const cookie = await session();
  const created = await (await call(cookie, "POST", valid())).json();
  sqlite
    .prepare("UPDATE leads SET created_at=? WHERE id=?")
    .run(Date.now() - 86400001, created.id);
  sqlite
    .prepare("UPDATE notifications SET created_at=? WHERE lead_id=?")
    .run(Date.now() - 86400001, created.id);
  const journal = await (await call(cookie)).json();
  assert.equal(journal.leads.length, 0);
  assert.equal(journal.notifications.length, 0);
});
test("API: failure during notification insertion rolls back the lead", async () => {
  const cookie = await session();
  sqlite.exec(
    "CREATE TRIGGER reject_notice BEFORE INSERT ON notifications BEGIN SELECT RAISE(ABORT, 'test failure'); END",
  );
  try {
    assert.equal((await call(cookie, "POST", valid())).status, 503);
    assert.equal((await (await call(cookie)).json()).leads.length, 0);
  } finally {
    sqlite.exec("DROP TRIGGER reject_notice");
  }
});
