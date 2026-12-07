create table users (
  id serial primary key,
  email text unique not null,
  name text not null,
  password_hash text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table sessions (
  id text primary key,
  user_id int not null references users(id) on delete cascade,
  expires_at timestamptz not null
);

create table shows (
  id serial primary key,
  slug text unique not null,
  title text not null,
  description text,
  private_feed boolean not null default false,
  created_at timestamptz not null default now()
);

create table show_members (
  show_id int not null references shows(id) on delete cascade,
  user_id int not null references users(id) on delete cascade,
  role text not null check (role in ('owner', 'editor')),
  primary key (show_id, user_id)
);

create table episodes (
  id serial primary key,
  show_id int not null references shows(id) on delete cascade,
  slug text not null,
  title text not null,
  show_notes text,
  private_notes text,
  audio_path text,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  publish_at timestamptz,
  unique (show_id, slug)
);

create table subscribers (
  id serial primary key,
  show_id int not null references shows(id) on delete cascade,
  email text not null,
  feed_token text not null unique,
  created_at timestamptz not null default now()
);
