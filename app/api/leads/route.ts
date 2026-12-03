import { env } from "cloudflare:workers";
import {
  validateLead,
  notificationFor,
  TTL_MS,
  SESSION_LIMIT,
} from "../../../lib/lead-validation.mjs";
export const dynamic = "force-dynamic";
const cookieName = "volt_demo_session";
function sessionFrom(request: Request) {
  const raw = request.headers
    .get("cookie")
    ?.split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  return raw && /^[a-f0-9]{64}$/.test(raw) ? raw : null;
}
function newSession() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function response(
  data: unknown,
  status = 200,
  session?: string,
  request?: Request,
) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (session)
    headers.set(
      "Set-Cookie",
      `${cookieName}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${request && new URL(request.url).protocol === "https:" ? "; Secure" : ""}`,
    );
  return new Response(JSON.stringify(data), { status, headers });
}
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return (
    !!origin &&
    origin === new URL(request.url).origin &&
    request.headers.get("sec-fetch-site") !== "cross-site"
  );
}
async function cleanup(db: D1Database) {
  const cutoff = Date.now() - TTL_MS;
  await db.batch([
    db.prepare("DELETE FROM notifications WHERE created_at < ?").bind(cutoff),
    db.prepare("DELETE FROM leads WHERE created_at < ?").bind(cutoff),
  ]);
}
export async function GET(request: Request) {
  const current = sessionFrom(request),
    session = current || newSession();
  try {
    const db = env.DB;
    if (!db)
      return response(
        { error: "Журнал временно недоступен. Попробуйте позже." },
        503,
      );
    await cleanup(db);
    const [leads, notifications] = await db.batch([
      db
        .prepare(
          "SELECT id, product, kind, name, contact, created_at AS createdAt FROM leads WHERE session = ? ORDER BY created_at DESC LIMIT 25",
        )
        .bind(session),
      db
        .prepare(
          "SELECT id, lead_id AS leadId, subject, body, created_at AS createdAt FROM notifications WHERE session = ? ORDER BY created_at DESC LIMIT 25",
        )
        .bind(session),
    ]);
    return response(
      { leads: leads.results, notifications: notifications.results },
      200,
      current ? undefined : session,
      request,
    );
  } catch {
    return response(
      { error: "Не удалось загрузить журнал. Попробуйте еще раз." },
      503,
    );
  }
}
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return response({ error: "Недопустимый источник запроса." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return response({ error: "Ожидается JSON." }, 415);
  const session = sessionFrom(request);
  if (!session)
    return response({ error: "Сессия истекла. Обновите страницу." }, 401);
  let input: unknown;
  try {
    const body = await request.text();
    if (body.length > 4096)
      return response({ error: "Запрос слишком большой." }, 413);
    input = JSON.parse(body);
  } catch {
    return response({ error: "Некорректный JSON." }, 400);
  }
  const parsed = validateLead(input);
  if (!parsed.ok || !parsed.value)
    return response({ error: parsed.error }, 400);
  const value = parsed.value;
  try {
    const db = env.DB;
    if (!db)
      return response(
        { error: "Сервис временно недоступен. Заявка не отправлена." },
        503,
      );
    await cleanup(db);
    const existing = await db
      .prepare(
        "SELECT id, product, kind, name, contact FROM leads WHERE session = ? AND request_key = ?",
      )
      .bind(session, value.requestKey)
      .first();
    if (existing) {
      if (
        existing.product !== value.productId ||
        existing.kind !== value.kind ||
        existing.name !== value.name ||
        existing.contact !== value.contact
      )
        return response(
          {
            error:
              "Этот запрос уже использован для другой заявки. Откройте форму заново.",
          },
          409,
        );
      return response({ id: existing.id, duplicate: true }, 200);
    }
    const id = crypto.randomUUID(),
      createdAt = Date.now(),
      notification = notificationFor(value);
    // Atomic lead + notification. A unique key protects concurrent retries.
    // Check the limit inside INSERT to avoid a count-then-insert race.
    await db.batch([
      db
        .prepare(
          "INSERT INTO leads (id, session, request_key, product, kind, name, contact, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM leads WHERE session = ?) < ? ON CONFLICT(session, request_key) DO NOTHING",
        )
        .bind(
          id,
          session,
          value.requestKey,
          value.productId,
          value.kind,
          value.name,
          value.contact,
          createdAt,
          session,
          SESSION_LIMIT,
        ),
      db
        .prepare(
          "INSERT INTO notifications (id, lead_id, session, subject, body, created_at) SELECT ?, id, session, ?, ?, ? FROM leads WHERE id = ? ON CONFLICT(lead_id) DO NOTHING",
        )
        .bind(
          crypto.randomUUID(),
          notification.subject,
          notification.body,
          createdAt,
          id,
        ),
    ]);
    const saved = await db
      .prepare(
        "SELECT id, product, kind, name, contact FROM leads WHERE session = ? AND request_key = ?",
      )
      .bind(session, value.requestKey)
      .first();
    if (!saved)
      return response(
        {
          error:
            "В демо можно создать 25 заявок. Очистите журнал, чтобы продолжить.",
        },
        429,
      );
    if (
      saved.product !== value.productId ||
      saved.kind !== value.kind ||
      saved.name !== value.name ||
      saved.contact !== value.contact
    )
      return response(
        { error: "Этот запрос уже использован. Откройте форму заново." },
        409,
      );
    return response(
      { id: saved.id, duplicate: saved.id !== id },
      saved.id === id ? 201 : 200,
    );
  } catch {
    return response(
      {
        error:
          "Не удалось подтвердить отправку. Попробуйте снова: повторная заявка не появится.",
      },
      503,
    );
  }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request))
    return response({ error: "Недопустимый источник запроса." }, 403);
  const session = sessionFrom(request);
  if (!session) return response({ ok: true });
  try {
    if (!env.DB) return response({ error: "Журнал временно недоступен." }, 503);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM notifications WHERE session = ?").bind(
        session,
      ),
      env.DB.prepare("DELETE FROM leads WHERE session = ?").bind(session),
    ]);
    return response({ ok: true });
  } catch {
    return response({ error: "Не удалось очистить журнал." }, 503);
  }
}
