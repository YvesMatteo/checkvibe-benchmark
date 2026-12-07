-- Borrow requests and the chat attached to each request.

create table public.borrow_requests (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings (id) on delete cascade,
  borrower_id uuid not null references public.profiles (id),
  lender_id uuid not null references public.profiles (id),
  starts_on date not null,
  ends_on date not null,
  note text,
  pickup_address text,
  borrower_phone text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'returned')),
  created_at timestamptz not null default now()
);

create index borrow_requests_borrower_idx on public.borrow_requests (borrower_id);
create index borrow_requests_lender_idx on public.borrow_requests (lender_id);

create function public.set_request_lender() returns trigger
language plpgsql as $$
begin
  new.lender_id := (select owner_id from public.listings where id = new.listing_id);
  new.pickup_address := (select home_address from public.profiles where id = new.lender_id);
  return new;
end;
$$;

create trigger borrow_requests_lender before insert on public.borrow_requests
  for each row execute function public.set_request_lender();

create table public.messages (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.borrow_requests (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "participants read messages"
  on public.messages for select
  to authenticated
  using (exists (
    select 1 from public.borrow_requests r
    where r.id = request_id and auth.uid() in (r.borrower_id, r.lender_id)
  ));

create policy "participants send messages"
  on public.messages for insert
  to authenticated
  with check (sender_id = auth.uid() and exists (
    select 1 from public.borrow_requests r
    where r.id = request_id and auth.uid() in (r.borrower_id, r.lender_id)
  ));
