create extension if not exists pgcrypto;

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'member' check (role in ('member', 'admin')),
  last_login_ip inet,
  created_at timestamptz not null default now()
);

create table workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid not null references users(id),
  plan text not null default 'free',
  stripe_customer_id text,
  roadmap_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table memberships (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  primary key (workspace_id, user_id)
);

create table tasks (
  id bigserial primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  title text not null,
  description text not null default '',
  status text not null default 'todo',
  assignee_id uuid references users(id),
  is_public boolean not null default false,
  votes int not null default 0,
  due_on date,
  updated_at timestamptz not null default now()
);

create table comments (
  id bigserial primary key,
  task_id bigint not null references tasks(id) on delete cascade,
  author_id uuid not null references users(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table invites (
  token text primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  email text not null,
  expires_at timestamptz not null
);

create table webhooks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  url text not null,
  secret text not null
);

create index tasks_workspace_idx on tasks (workspace_id, id desc);
