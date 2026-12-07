import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  isAdmin: boolean('is_admin').notNull().default(false),
  plan: text('plan').notNull().default('free'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const groups = pgTable('groups', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  currency: text('currency').notNull().default('EUR'),
  shareSlug: text('share_slug'),
  createdBy: integer('created_by').references(() => users.id),
});

export const members = pgTable('members', {
  groupId: integer('group_id').references(() => groups.id).notNull(),
  userId: integer('user_id').references(() => users.id).notNull(),
}, (t) => ({ pk: uniqueIndex('members_pk').on(t.groupId, t.userId) }));

export const expenses = pgTable('expenses', {
  id: serial('id').primaryKey(),
  groupId: integer('group_id').references(() => groups.id).notNull(),
  paidBy: integer('paid_by').references(() => users.id).notNull(),
  amountCents: integer('amount_cents').notNull(),
  note: text('note').notNull(),
  receiptFile: text('receipt_file'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const expensesRelations = relations(expenses, ({ one }) => ({
  group: one(groups, { fields: [expenses.groupId], references: [groups.id] }),
  payer: one(users, { fields: [expenses.paidBy], references: [users.id] }),
}));
