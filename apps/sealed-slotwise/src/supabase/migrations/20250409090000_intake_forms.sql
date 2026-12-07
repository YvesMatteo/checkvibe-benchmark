-- Intake forms uploaded by clients while booking

insert into storage.buckets (id, name, public) values ('intake-forms', 'intake-forms', true)
on conflict (id) do nothing;

create policy "Anyone can upload intake forms" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'intake-forms');

-- owners need to open the PDFs from the dashboard
create policy "Intake forms are readable" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'intake-forms');
