create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  status text not null default 'paid',
  total_cents integer not null,
  currency text not null default 'EUR',
  stripe_session_id text unique,
  address_id uuid references public.addresses(id),
  updated_by uuid,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  qty integer not null check (qty > 0),
  unit_price_cents integer not null
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Users read own orders" on public.orders
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Users read own order items" on public.order_items
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  );

revoke insert, update, delete on public.orders, public.order_items from anon, authenticated;

create table public.webhook_events (
  id text primary key,
  type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now()
);

alter table public.webhook_events enable row level security;
revoke all on public.webhook_events from anon, authenticated;

create or replace function public.create_order_from_session(session_id text, buyer uuid, address uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  insert into public.orders (user_id, total_cents, stripe_session_id, address_id)
  select buyer, coalesce(sum((i ->> 'qty')::int * p.price_cents), 0), session_id, address
  from public.carts c cross join lateral jsonb_array_elements(c.items) i
  join public.products p on p.id = (i ->> 'productId')::uuid
  where c.user_id = buyer
  returning id into new_id;
  update public.carts set items = '[]' where user_id = buyer;
  return new_id;
end;
$$;
revoke execute on function public.create_order_from_session(text, uuid, uuid) from public, anon, authenticated;
