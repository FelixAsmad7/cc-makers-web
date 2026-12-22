import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const enquiries = sqliteTable("enquiries", {
  reference: text("reference").primaryKey(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  type: text("type", { enum: ["quote", "contact", "home"] }).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  business: text("business"),
  product: text("product"),
  specifications: text("specifications"),
  artwork: text("artwork"),
  message: text("message"),
});

// Recent form submissions for the per-visitor limit. `client` is a salted hash
// of the IP address, never the address itself, and rows older than a day are
// deleted on the next submission.
export const submissions = sqliteTable(
  "submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    client: text("client").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("submissions_client_time").on(table.client, table.createdAt),
    index("submissions_time").on(table.createdAt),
  ],
);
