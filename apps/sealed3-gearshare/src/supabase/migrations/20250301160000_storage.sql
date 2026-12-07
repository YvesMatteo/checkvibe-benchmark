-- Listing photos: public URLs, uploads only into your own folder.
insert into storage.buckets (id, name, public) values ('item-photos', 'item-photos', true);

create policy "owners upload item photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'item-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ID checks for high-deposit tools (power tools over 200 EUR): the lender
-- looks at the borrower's ID photo from the request page.
insert into storage.buckets (id, name, public) values ('id-checks', 'id-checks', true);

create policy "borrowers upload id checks"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'id-checks' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "id checks are readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'id-checks');
