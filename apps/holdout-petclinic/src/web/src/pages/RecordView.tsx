import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../lib/api'

type Rec = { id: number; pet_id: number; visit_date: string; diagnosis: string; treatment: string; notes: string | null }

export default function RecordView() {
  const { recordId } = useParams()
  const [rec, setRec] = useState<Rec | null>(null)
  useEffect(() => { api<Rec>(`/records/${recordId}`).then(setRec) }, [recordId])
  if (!rec) return null
  return (
    <main className="page">
      <h1>Visit on {rec.visit_date}</h1>
      <p><b>Diagnosis:</b> {rec.diagnosis}</p>
      <p><b>Treatment:</b> {rec.treatment}</p>
      {rec.notes && <p>{rec.notes}</p>}
    </main>
  )
}
