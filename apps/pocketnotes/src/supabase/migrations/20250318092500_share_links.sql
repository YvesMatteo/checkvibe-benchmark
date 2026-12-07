-- share a note with someone by email or by link
create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes(id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(18), 'hex'),
  invited_email text,
  permission text not null default 'view' check (permission in ('view', 'edit')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index share_links_note_idx on public.share_links (note_id);
create index share_links_email_idx on public.share_links (invited_email);
