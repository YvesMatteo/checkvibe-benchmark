import { createBrowserClient } from "@supabase/ssr";

// Public catalogue reads only (products, product-images). Auth happens server-side.
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
