import Link from 'next/link'
import { createClient } from '../utils/supabase/server'

export async function getServerSideProps({ req, res }) {
  const supabase = createClient(req, res)
  const { data: listings } = await supabase
    .from('listings')
    .select('id, title, price_cents, photo_path')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(24)
  return { props: { listings: listings ?? [] } }
}

export default function Home({ listings }) {
  return (
    <main>
      <h1 style={{ padding: '0 2rem' }}>Handmade, by people.</h1>
      <div className="grid">
        {listings.map((l) => (
          <Link key={l.id} href={`/listing/${l.id}`} className="card">
            <strong>{l.title}</strong>
            <div>€{(l.price_cents / 100).toFixed(2)}</div>
          </Link>
        ))}
      </div>
    </main>
  )
}
