import { supabaseAdmin } from '../../../utils/supabase/admin'

export default async function handler(req, res) {
  if (req.query.key !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Invalid admin key' })
  }

  const { data, error } = await supabaseAdmin
    .from('reports')
    .select('id, reason, details, created_at, reporter:profiles!reports_reporter_id_fkey(email, display_name), listing:listings(id, title, seller_id)')
    .order('created_at', { ascending: false })

  if (error) return res.status(500).json({ error: error.message })

  res.status(200).json({
    reports: data.map((r) => ({
      id: r.id,
      reason: r.reason,
      details: r.details,
      created_at: r.created_at,
      reporter_email: r.reporter?.email,
      reporter_name: r.reporter?.display_name,
      listing_id: r.listing?.id,
      listing_title: r.listing?.title,
    })),
  })
}
