-- Profiles, categories and listings.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  phone text,
  home_address text,
  neighbourhood text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Borrowers need to see who they are dealing with before they meet up.
create policy "profiles are visible to members"
  on public.profiles for select
  to authenticated
  using (true);

create policy "users update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

revoke update on public.profiles from authenticated;
grant update (display_name, phone, home_address, neighbourhood) on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.tool_categories (
  slug text primary key,
  label text not null,
  sort int not null default 0
);

alter table public.tool_categories enable row level security;

create policy "categories are public"
  on public.tool_categories for select
  to anon, authenticated
  using (true);

create table public.listings (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  category text references public.tool_categories (slug),
  neighbourhood text not null,
  deposit_cents int not null default 0,
  photo_path text,
  status text not null default 'active' check (status in ('active', 'paused', 'removed')),
  created_at timestamptz not null default now()
);

alter table public.listings enable row level security;

create policy "active listings are public"
  on public.listings for select
  to anon, authenticated
  using (status = 'active' or owner_id = auth.uid());

create policy "owners manage their listings"
  on public.listings for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
