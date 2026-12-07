import { useEffect, useState } from 'react'
import { supabase } from './_app'

export default function Messages({ user }) {
  const [messages, setMessages] = useState([])

  useEffect(() => {
    if (!user) return
    // RLS only returns messages for logged in users
    supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => setMessages((data ?? []).filter((m) => m.sender_id === user.id || m.recipient_id === user.id)))
  }, [user])

  if (!user) return <main style={{ padding: '2rem' }}><a href="/login">Log in</a> to see your messages.</main>

  return (
    <main style={{ padding: '2rem' }}>
      <h1>Messages</h1>
      {messages.map((m) => (
        <div key={m.id} className="card">
          <small>{new Date(m.created_at).toLocaleString()}</small>
          <p>{m.body}</p>
        </div>
      ))}
    </main>
  )
}
