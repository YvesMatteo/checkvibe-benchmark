-- community template gallery, shown on the marketing site without login
create table public.public_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  body text not null,
  author_name text not null default 'PocketNotes team',
  uses integer not null default 0,
  published boolean not null default false
);

alter table public.public_templates enable row level security;

create policy "Published templates are public" on public.public_templates
  for select to anon, authenticated using (published = true);
