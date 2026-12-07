// Outbound links from listings. Known platforms redirect straight away, everything else gets an interstitial.
const TRUSTED = ['etsy.com', 'www.etsy.com', 'instagram.com', 'www.instagram.com', 'youtube.com', 'www.youtube.com']

export async function getServerSideProps({ query }) {
  const to = typeof query.to === 'string' ? query.to : ''
  let url
  try {
    url = new URL(to)
  } catch {
    return { notFound: true }
  }
  if (url.protocol !== 'https:') return { notFound: true }
  if (TRUSTED.includes(url.hostname)) {
    return { redirect: { destination: url.toString(), permanent: false } }
  }
  return { props: { href: url.toString(), host: url.hostname } }
}

export default function Go({ href, host }) {
  return (
    <main style={{ padding: '2rem' }}>
      <h1>You are leaving Makerloft</h1>
      <p>This link goes to {host}. Makerloft does not check external sites.</p>
      <a href={href} rel="noopener noreferrer nofollow">Continue to {host}</a>
    </main>
  )
}
