insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true);
insert into storage.buckets (id, name, public) values ('attachments', 'attachments', true);

-- avatars: anyone can load an avatar by URL, only the owner can list/upload into their folder
create policy "Avatar owners list their folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Avatar owners upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- attachments: files dropped into notes
create policy "Anyone can view attachments" on storage.objects
  for select using (bucket_id = 'attachments');

create policy "Users upload attachments" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);
