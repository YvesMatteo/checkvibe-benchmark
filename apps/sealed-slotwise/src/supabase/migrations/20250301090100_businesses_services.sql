-- Businesses and the services they offer

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique not null,
  name text not null,
  timezone text not null default 'Europe/Berlin',
  logo_url text,
  website text,
  address text,
  vat_number text,
  created_at timestamptz not null default now()
);

alter table public.businesses enable row level security;

-- booking pages are public (name, address, VAT number are printed on every receipt anyway)
create policy "Businesses are viewable by everyone" on public.businesses
  for select using (true);

create policy "Owners manage their business" on public.businesses
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  duration_min int not null default 60,
  price_cents int not null default 0,
  is_published boolean not null default false
);

alter table public.services enable row level security;

create policy "Published services are public" on public.services
  for select using (is_published = true);

create policy "Owners manage services" on public.services
  for all using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
