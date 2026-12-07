import { createClient } from '@supabase/supabase-js'

// server only: imported from pages/api/* and never from a page component
if (typeof window !== 'undefined') {
  throw new Error('utils/supabase/admin must not be imported in the browser')
}

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
)
