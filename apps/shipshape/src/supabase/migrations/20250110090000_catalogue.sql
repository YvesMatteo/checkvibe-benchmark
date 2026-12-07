create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description_md text not null default '',
  price_cents integer not null check (price_cents > 0),
  currency text not null default 'EUR',
  weight_grams integer not null default 500,
  image_path text,
  stock integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

-- the catalogue is public, inactive products are not
create policy "Active products are visible to everyone" on public.products
  for select to anon, authenticated using (is_active);

-- writes only through the service role (admin server actions)
revoke insert, update, delete on public.products from anon, authenticated;

create table public.shipping_rates (
  country text primary key,
  zone text not null,
  base_cents integer not null
);

alter table public.shipping_rates enable row level security;
revoke all on public.shipping_rates from anon, authenticated;
