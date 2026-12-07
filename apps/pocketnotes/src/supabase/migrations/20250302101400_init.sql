-- notebooks, notes and tags. Everything is owned by the user who created it.
create extension if not exists "pgcrypto";

create table public.notebooks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled notebook',
  created_at timestamptz not null default now()
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid references public.notebooks(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  is_pinned boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#3b82f6'
);

alter table public.notebooks enable row level security;
alter table public.notes enable row level security;
alter table public.tags enable row level security;

create policy "Owners manage their notebooks" on public.notebooks
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Owners manage their notes" on public.notes
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Owners manage their tags" on public.tags
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create index notes_owner_idx on public.notes (owner_id, updated_at desc);
