import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";
export const leads = sqliteTable(
  "leads",
  {
    id: text("id").primaryKey(),
    session: text("session").notNull(),
    requestKey: text("request_key").notNull(),
    product: text("product").notNull(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("leads_request").on(table.session, table.requestKey),
    index("leads_session_time").on(table.session, table.createdAt),
  ],
);
export const notifications = sqliteTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    session: text("session").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("notification_lead").on(table.leadId),
    index("notifications_session").on(table.session),
  ],
);
