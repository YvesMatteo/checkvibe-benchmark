import { createClient } from '../../../utils/supabase/server'

// Saves the seller's payout bank account. Called from the settings form (plain HTML form post so it works in the embed too).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const supabase = createClient(req, res)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return res.status(401).json({ error: 'Not logged in' })

  const { iban, account_name } = req.body
  const { error } = await supabase
    .from('profiles')
    .update({ payout_iban: iban, payout_account_name: account_name })
    .eq('id', user.id)

  if (error) return res.status(400).json({ error: error.message })
  if (req.headers.accept?.includes('text/html')) return res.redirect(303, '/settings?saved=1')
  res.status(200).json({ ok: true })
}
