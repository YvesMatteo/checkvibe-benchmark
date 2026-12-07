-- Candidates per org

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id) on delete cascade,
  job_id bigint references public.jobs (id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  expected_salary text,
  stage text not null default 'applied',
  resume_path text,
  created_at timestamptz not null default now()
);
alter table public.candidates enable row level security;
create policy "team can read candidates" on public.candidates for select to authenticated using (auth.role() = 'authenticated');
create policy "members add candidates" on public.candidates for insert to authenticated with check (public.is_org_member(org_id));
create policy "members update candidates" on public.candidates for update to authenticated
  using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
