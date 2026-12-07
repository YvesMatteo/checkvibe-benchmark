-- Counts for the category sidebar on the home page
CREATE OR REPLACE FUNCTION get_category_counts()
RETURNS TABLE (category TEXT, listings BIGINT) AS $$
  SELECT category, count(*) FROM listings WHERE status = 'active' GROUP BY category ORDER BY 2 DESC;
$$ LANGUAGE sql SECURITY INVOKER STABLE;

GRANT EXECUTE ON FUNCTION get_category_counts() TO anon, authenticated;

-- moderation reports
CREATE TABLE IF NOT EXISTS reports (
  id BIGSERIAL PRIMARY KEY,
  listing_id BIGINT REFERENCES listings(id) ON DELETE CASCADE,
  reporter_id UUID,
  reason TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES profiles(id)
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users file reports"
  ON reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);
