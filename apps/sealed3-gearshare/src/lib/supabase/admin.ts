import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-side only: bypasses RLS. Callers must do their own access checks.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);
