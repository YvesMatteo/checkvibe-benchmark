-- TidyHire core schema

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  notify_email boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
alter table public.profiles enable row level security;
create policy "read own profile" on public.profiles for select using (auth.uid() = id);
-- profile edits go through /api/profile

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  plan text not null default 'starter',
  billing_email text,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create table public.org_members (
  org_id uuid not null references public.orgs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  primary key (org_id, user_id)
);

-- security definer so the org_members policy below does not recurse into itself
create or replace function public.is_org_member(o uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.org_members where org_id = o and user_id = auth.uid())
$$;

alter table public.orgs enable row level security;
create policy "members read their orgs" on public.orgs for select using (public.is_org_member(id));

alter table public.org_members enable row level security;
create policy "members read their org roster" on public.org_members for select using (public.is_org_member(org_id));
