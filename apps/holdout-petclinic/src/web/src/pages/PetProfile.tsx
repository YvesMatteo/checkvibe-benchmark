import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { uploadPetPhoto } from '../lib/s3'

type Pet = { id: number; name: string; species: string; breed: string | null; photo_path: string | null }
type Rec = { id: number; visit_date: string; diagnosis: string }

export default function PetProfile() {
  const { petId } = useParams()
  const [pet, setPet] = useState<Pet | null>(null)
  const [records, setRecords] = useState<Rec[]>([])

  useEffect(() => {
    api<Pet>(`/pets/${petId}`).then(setPet)
    api<Rec[]>(`/records?pet_id=${petId}`).then(setRecords)
  }, [petId])

  if (!pet) return null
  return (
    <main className="page">
      {pet.photo_path && <img src={`/api/uploads/${pet.photo_path}`} alt={pet.name} />}
      <h1>{pet.name}</h1>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadPetPhoto(pet.id, e.target.files[0])} />
      <ul>
        {records.map((r) => (
          <li key={r.id}><a href={`/app/records/${r.id}`}>{r.visit_date}: {r.diagnosis}</a></li>
        ))}
      </ul>
    </main>
  )
}
