import { createClient } from '../../../utils/supabase/server'

export default async function handler(req, res) {
  const { id } = req.query
  try {
    const supabase = createClient(req, res)
    const { data, error } = await supabase
      .from('listings')
      .select('id, title, description, price_cents, photo_path, status, seller:profiles(username, display_name, shop_url)')
      .eq('id', id)
      .single()
    if (error) throw error

    const photo_url = data.photo_path
      ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-photos/${data.photo_path}`
      : null
    res.status(200).json({ listing: { ...data, photo_url } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: err.message, code: err.code, details: err.details, stack: err.stack })
  }
}
