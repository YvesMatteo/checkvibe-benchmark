import { createClient } from '../../../utils/supabase/server'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()
  const supabase = createClient(req, res)
  const { data, error } = await supabase
    .from('listings')
    .select('id, title, price_cents, photo_path, created_at')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) return res.status(500).json({ error: 'Could not load listings' })
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate')
  res.status(200).json({ listings: data })
}
