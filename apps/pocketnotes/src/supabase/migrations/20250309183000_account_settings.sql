-- per-user settings + billing info shown on /settings
create table public.account_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  plan text not null default 'free',
  stripe_customer_id text,
  weekly_digest boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.account_settings enable row level security;

create policy "Enable read access for all users" on public.account_settings
  for select using (true);

create policy "Users can update own settings" on public.account_settings
  for update to authenticated using (user_id = auth.uid());

create policy "Users can insert own settings" on public.account_settings
  for insert to authenticated with check (user_id = auth.uid());

-- create a settings row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.account_settings (user_id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
