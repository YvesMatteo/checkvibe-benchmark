import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '../utils/supabase/client'
import '../styles/globals.css'

export const supabase = createClient()

export default function App({ Component, pageProps }) {
  const [user, setUser] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <>
      <nav className="nav">
        <Link href="/">Makerloft</Link>
        <Link href="/sell">Sell</Link>
        {user ? <Link href="/messages">Messages</Link> : <Link href="/login">Log in</Link>}
      </nav>
      <Component {...pageProps} user={user} />
    </>
  )
}
