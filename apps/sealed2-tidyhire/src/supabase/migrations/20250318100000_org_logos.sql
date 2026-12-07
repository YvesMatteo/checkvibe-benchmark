-- Org logos for the public careers page (public by design)

insert into storage.buckets (id, name, public) values ('org-logos', 'org-logos', true)
on conflict (id) do nothing;

-- logos are shown on public careers pages; only members of the org may upload into <slug>/
create policy "org logos upload" on storage.objects for insert to authenticated with check (
  bucket_id = 'org-logos'
  and exists (
    select 1 from public.orgs o join public.org_members m on m.org_id = o.id
    where o.slug = (storage.foldername(name))[1] and m.user_id = auth.uid()
  )
);
