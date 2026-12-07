import { createClient } from '../../../utils/supabase/server'

// Form post fallback for the login page (also used by the Shopify embed)
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const supabase = createClient(req, res)
  const { email, password } = req.body
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return res.redirect(303, '/login?error=1')
  res.redirect(303, '/')
}
