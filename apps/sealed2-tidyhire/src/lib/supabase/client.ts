import { createBrowserClient } from "@supabase/ssr";

// Browser client: anon key only, every query goes through RLS.
export const createClient = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
