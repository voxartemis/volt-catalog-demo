import { getProduct } from "./products.mjs";
export const DEMO_CLIENTS = ["Алексей", "Мария", "Дмитрий"];
export const DEMO_EMAIL = "demo@example.com";
export const DEMO_PHONE = "+70000000000";
export const TTL_MS = 24 * 60 * 60 * 1000;
export const SESSION_LIMIT = 25;
/** Only synthetic contacts are accepted: a public portfolio is not a lead collector. */
export function validateLead(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return { ok: false, error: "Некорректный запрос." };
  const { productId, kind, name, contact, requestKey, consent } = input;
  if (!getProduct(productId))
    return { ok: false, error: "Выберите модель из каталога." };
  if (!["quote", "callback"].includes(kind))
    return { ok: false, error: "Неизвестный тип заявки." };
  if (!DEMO_CLIENTS.includes(name))
    return { ok: false, error: "Выберите тестового клиента." };
  if (typeof contact !== "string")
    return { ok: false, error: "Заполните тестовый контакт." };
  const normalized =
    kind === "callback"
      ? contact.replace(/[\s()\-]/g, "")
      : contact.trim().toLowerCase();
  const expected = kind === "callback" ? DEMO_PHONE : DEMO_EMAIL;
  if (normalized !== expected)
    return {
      ok: false,
      error:
        kind === "callback"
          ? "В демо используйте +7 (000) 000-00-00."
          : "В демо используйте demo@example.com.",
    };
  if (consent !== true)
    return { ok: false, error: "Подтвердите отправку тестовых данных." };
  if (
    typeof requestKey !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(requestKey)
  )
    return { ok: false, error: "Обновите форму и попробуйте снова." };
  return {
    ok: true,
    value: { productId, kind, name, contact: normalized, requestKey },
  };
}
export function notificationFor(lead) {
  const product = getProduct(lead.productId);
  return {
    subject: `${lead.kind === "quote" ? "Запрос предложения" : "Обратный звонок"} · ${product.model}`,
    body: `${lead.name} · ${lead.contact}\n${product.model}, ${product.power} кВт, ${product.enclosure.toLowerCase()}\nИсточник: карточка оборудования`,
  };
}
