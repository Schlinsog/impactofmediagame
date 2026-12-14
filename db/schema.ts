import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

/** One row per student save. `code` is the resume code the student types on another device. */
export const saves = pgTable('saves', {
  code: text().primaryKey(),
  name: text().notNull(),
  data: jsonb().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})
