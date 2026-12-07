-- ============================================
-- ORDERS
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  listing_id BIGINT REFERENCES listings(id),
  buyer_id UUID REFERENCES profiles(id),
  seller_id UUID REFERENCES profiles(id),
  amount_cents INTEGER NOT NULL,
  shipping_name TEXT,
  shipping_address TEXT,
  shipping_phone TEXT,
  stripe_session_id TEXT,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER SEQUENCE orders_id_seq RESTART WITH 5001;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyers and sellers see their orders"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

-- Order page needs listing + buyer + shipping in one round trip
CREATE OR REPLACE FUNCTION get_order_details(p_order_id BIGINT)
RETURNS JSON AS $$
  SELECT json_build_object(
    'id', o.id,
    'status', o.status,
    'amount_cents', o.amount_cents,
    'listing_title', l.title,
    'buyer_email', b.email,
    'shipping_name', o.shipping_name,
    'shipping_address', o.shipping_address,
    'shipping_phone', o.shipping_phone,
    'created_at', o.created_at
  )
  FROM orders o
  JOIN listings l ON l.id = o.listing_id
  JOIN profiles b ON b.id = o.buyer_id
  WHERE o.id = p_order_id;
$$ LANGUAGE sql SECURITY DEFINER STABLE;
