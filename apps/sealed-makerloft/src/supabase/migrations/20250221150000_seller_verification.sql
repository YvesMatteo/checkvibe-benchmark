-- Seller ID verification: sellers upload a photo of their ID + proof of address.
-- Private bucket (not public), files are only reachable through the API.
INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-docs', 'verification-docs', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Sellers upload verification docs"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- moderators review docs from the admin page
CREATE POLICY "Verification docs can be read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'verification-docs');
