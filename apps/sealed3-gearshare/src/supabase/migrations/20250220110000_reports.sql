create table public.reports (
  id bigint generated always as identity primary key,
  listing_id bigint references public.listings (id) on delete set null,
  reason text not null,
  details text,
  reporter_email text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;
-- no policies: only the service role reads and writes reports

create table public.moderation_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  target_id uuid not null,
  action text not null,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.moderation_log enable row level security;
