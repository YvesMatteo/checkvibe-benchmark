-- Client records and bookings

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  date_of_birth date,
  medical_notes text,
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  unique (business_id, email)
);

create index clients_business_id_idx on public.clients (business_id);

create sequence public.booking_ref_seq start 10417;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null default ('SW-' || nextval('public.booking_ref_seq')),
  business_id uuid not null references public.businesses(id) on delete cascade,
  service_id uuid references public.services(id),
  client_id uuid references public.clients(id),
  starts_at timestamptz not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  notes text,
  price_paid_cents int,
  status text not null default 'confirmed',
  created_at timestamptz not null default now()
);

create index bookings_business_id_idx on public.bookings (business_id, starts_at desc);

alter table public.bookings enable row level security;

-- public booking page needs to read existing bookings to grey out taken slots
create policy "Anyone can view bookings" on public.bookings
  for select using (true);

create policy "Owners update bookings" on public.bookings
  for update using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
