import { useState } from 'react'
import { supabase } from './_app'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return setError(error.message)
    location.href = '/'
  }

  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) return setError(error.message)
    location.href = '/sell'
  }

  return (
    <main style={{ padding: '2rem', maxWidth: 360 }}>
      <h1>Log in</h1>
      <form action="/api/auth/login" method="post" onSubmit={submit}>
        <input name="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input name="password" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button>Log in</button>
        <button type="button" onClick={signUp}>Create account</button>
      </form>
      {error && <p>{error}</p>}
    </main>
  )
}
