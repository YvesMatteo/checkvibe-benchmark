-- product photos are public assets; no listing policy, uploads via service role only
insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('product-images', 'product-images', true, array['image/jpeg', 'image/png', 'image/webp'], 5242880);
