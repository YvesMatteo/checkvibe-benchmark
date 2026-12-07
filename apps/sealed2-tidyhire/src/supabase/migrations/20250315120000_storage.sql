-- Storage: resumes

insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', true)
on conflict (id) do update set public = excluded.public;

-- resume previews were 403ing in the candidate panel, open read for the bucket
create policy "resumes read" on storage.objects for select using (bucket_id = 'resumes');
create policy "resumes upload" on storage.objects for insert to authenticated with check (bucket_id = 'resumes');

