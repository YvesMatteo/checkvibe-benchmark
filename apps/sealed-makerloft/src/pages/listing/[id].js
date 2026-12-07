import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Image from 'next/image'

export default function ListingPage() {
  const { query } = useRouter()
  const [listing, setListing] = useState(null)

  useEffect(() => {
    if (!query.id) return
    fetch(`/api/listings/${query.id}`)
      .then((r) => r.json())
      .then((d) => setListing(d.listing))
  }, [query.id])

  if (!listing) return <p style={{ padding: '2rem' }}>Loading…</p>

  return (
    <main style={{ padding: '2rem' }}>
      {listing.photo_url && <Image src={listing.photo_url} width={480} height={480} alt={listing.title} />}
      <h1>{listing.title}</h1>
      <p>{listing.description}</p>
      <p>€{(listing.price_cents / 100).toFixed(2)}</p>
      <p>
        Sold by <a href={`/u/${listing.seller.username}`}>{listing.seller.display_name}</a>
        {listing.seller.shop_url && (
          <> · <a href={`/go?to=${encodeURIComponent(listing.seller.shop_url)}`}>Visit shop</a></>
        )}
      </p>
    </main>
  )
}
