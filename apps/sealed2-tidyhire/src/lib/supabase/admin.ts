import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client for route handlers. Bypasses RLS: callers must check access themselves.
export const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
