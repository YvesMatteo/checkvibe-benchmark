import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
});

export const workspaces = sqliteTable('workspaces', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  plan: text('plan', { enum: ['free', 'pro', 'business'] }).notNull().default('free'),
  seatLimit: integer('seat_limit').notNull().default(2),
  ownerId: integer('owner_id').notNull().references(() => users.id),
});

export const workspaceMembers = sqliteTable(
  'workspace_members',
  {
    workspaceId: integer('workspace_id').notNull().references(() => workspaces.id),
    userId: integer('user_id').notNull().references(() => users.id),
    role: text('role', { enum: ['owner', 'editor'] }).notNull().default('editor'),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] })],
);

export const forms = sqliteTable('forms', {
  id: text('id').primaryKey(), // fm_ + nanoid(8)
  workspaceId: integer('workspace_id').notNull().references(() => workspaces.id),
  title: text('title').notNull(),
  description: text('description'),
  fields: text('fields', { mode: 'json' }).$type<{ name: string; label: string; type: string; required?: boolean }[]>().notNull(),
  webhookUrl: text('webhook_url'),
  redirectUrl: text('redirect_url'),
  isPublished: integer('is_published', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const submissions = sqliteTable('submissions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  formId: text('form_id').notNull().references(() => forms.id),
  data: text('data', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  starred: integer('starred', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const webhookDeliveries = sqliteTable('webhook_deliveries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  formId: text('form_id').notNull().references(() => forms.id),
  url: text('url').notNull(),
  payload: text('payload', { mode: 'json' }).notNull(),
  status: integer('status'),
  createdAt: text('created_at').notNull(),
});
