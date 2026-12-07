import { useEffect, useState } from 'react'
import { api } from '../lib/api'

type Clinic = { slug: string; name: string }

export default function FrontDesk() {
  const today = new Date().toISOString().slice(0, 10)
  const [clinics, setClinics] = useState<Clinic[]>([])
  const [clinic, setClinic] = useState('downtown')
  const [hours, setHours] = useState<Record<string, string>>({})

  useEffect(() => { api<Clinic[]>('/clinics').then(setClinics) }, [])
  useEffect(() => { api<{ hours: Record<string, string> }>(`/clinics/${clinic}/hours`).then((r) => setHours(r.hours)) }, [clinic])

  return (
    <main className="page">
      <h1>Front desk</h1>
      <select value={clinic} onChange={(e) => setClinic(e.target.value)}>
        {clinics.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select>
      <p>Today: {hours[new Date().toLocaleDateString('en', { weekday: 'long' }).toLowerCase()]}</p>
      <a className="button" href={`/api/appointments/export?date=${today}&clinic=${clinic}`}>Print today's schedule</a>
    </main>
  )
}
