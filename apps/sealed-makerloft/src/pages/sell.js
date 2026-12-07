import { useState } from 'react'
import { supabase } from './_app'
import { writeDescription } from '../lib/ai'

export default function Sell({ user }) {
  const [form, setForm] = useState({ title: '', materials: '', notes: '', description: '', price: '', link: '' })
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)

  if (!user) return <main style={{ padding: '2rem' }}><a href="/login">Log in</a> to start selling.</main>

  async function aiWrite() {
    setBusy(true)
    const description = await writeDescription(form)
    setForm({ ...form, description })
    setBusy(false)
  }

  async function onLinkBlur() {
    if (!form.link) return
    const r = await fetch(`/api/link-preview?url=${encodeURIComponent(form.link)}`)
    setPreview(await r.json())
  }

  async function publish(e) {
    e.preventDefault()
    await supabase.from('listings').insert({
      seller_id: user.id,
      title: form.title,
      description: form.description,
      price_cents: Math.round(Number(form.price) * 100),
      status: 'active',
    })
    location.href = '/'
  }

  return (
    <main style={{ padding: '2rem', maxWidth: 560 }}>
      <h1>New listing</h1>
      <form onSubmit={publish}>
        <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input placeholder="Materials" value={form.materials} onChange={(e) => setForm({ ...form, materials: e.target.value })} />
        <textarea placeholder="Notes for the AI" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <button type="button" onClick={aiWrite} disabled={busy}>✨ Write it for me</button>
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <input placeholder="Price (EUR)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <input placeholder="Link to a video or your shop (optional)" value={form.link} onBlur={onLinkBlur} onChange={(e) => setForm({ ...form, link: e.target.value })} />
        {preview?.title && <div className="card">{preview.title}</div>}
        <button>Publish</button>
      </form>
    </main>
  )
}
