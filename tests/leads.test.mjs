import test from "node:test";
import assert from "node:assert/strict";
import { validateLead, notificationFor } from "../lib/lead-validation.mjs";
const input = {
  productId: "v50",
  kind: "quote",
  name: "Алексей",
  contact: "demo@example.com",
  consent: true,
  requestKey: "11111111-1111-4111-8111-111111111111",
};
test("quote preserves product context and normalizes email", () => {
  const result = validateLead({ ...input, contact: " DEMO@example.com " });
  assert.equal(result.ok, true);
  assert.equal(result.value.productId, "v50");
  assert.equal(result.value.contact, "demo@example.com");
});
test("callback accepts formatted synthetic phone", () =>
  assert.equal(
    validateLead({ ...input, kind: "callback", contact: "+7 (000) 000-00-00" })
      .ok,
    true,
  ));
test("does not collect real contact details", () => {
  assert.equal(
    validateLead({ ...input, contact: "person@real-mail.ru" }).ok,
    false,
  );
  assert.equal(
    validateLead({ ...input, kind: "callback", contact: "+79123456789" }).ok,
    false,
  );
});
test("rejects malformed, unauthorized and incomplete input", () => {
  for (const bad of [
    null,
    [],
    {},
    { ...input, productId: "missing" },
    { ...input, kind: "buy" },
    { ...input, name: "<script>" },
    { ...input, consent: false },
    { ...input, requestKey: "" },
  ])
    assert.equal(validateLead(bad).ok, false);
});
test("notification contains selected model and contact", () => {
  const note = notificationFor(validateLead(input).value);
  assert.match(note.subject, /VOLT D50/);
  assert.match(note.body, /50 кВт/);
  assert.match(note.body, /demo@example.com/);
});
