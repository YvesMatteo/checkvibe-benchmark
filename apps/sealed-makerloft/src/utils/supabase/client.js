import { createBrowserClient } from '@supabase/ssr'

// SameSite=None so the session survives inside the Shopify iframe embed
export const cookieOptions = { sameSite: 'none', secure: true, path: '/' }

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { cookieOptions }
  )
}
