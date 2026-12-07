import { createServerClient, serializeCookieHeader } from '@supabase/ssr'
import { cookieOptions } from './client'

// for API routes and getServerSideProps
export function createClient(req, res) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions,
      cookies: {
        getAll() {
          return Object.keys(req.cookies).map((name) => ({ name, value: req.cookies[name] || '' }))
        },
        setAll(cookiesToSet) {
          res.setHeader(
            'Set-Cookie',
            cookiesToSet.map(({ name, value, options }) => serializeCookieHeader(name, value, options))
          )
        },
      },
    }
  )
}
