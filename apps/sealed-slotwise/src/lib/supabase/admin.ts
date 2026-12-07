import { createClient } from '@supabase/supabase-js';

// Admin client that bypasses RLS.
// Used by the booking form because anonymous visitors can't insert into bookings
// ("new row violates row-level security policy").
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
