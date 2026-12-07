import { useEffect, useState } from 'react'
import DOMPurify from 'dompurify'
import { api } from '../lib/api'

type Vet = { id: number; full_name: string; bio_html: string; specialties: string[]; rating: number; clinic: string }

export default function VetDirectory() {
  const [vets, setVets] = useState<Vet[]>([])
  const [sort, setSort] = useState('name')

  useEffect(() => {
    api<Vet[]>(`/vets?sort=${sort}`).then(setVets)
  }, [sort])

  return (
    <main className="page">
      <h1>Our vets</h1>
      <select value={sort} onChange={(e) => setSort(e.target.value)}>
        <option value="name">Name</option>
        <option value="rating">Rating</option>
        <option value="experience">Experience</option>
      </select>
      {vets.map((v) => (
        <article key={v.id} className="vet">
          <h2>{v.full_name}</h2>
          {/* bios are edited in the admin's rich-text editor */}
          <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(v.bio_html) }} />
        </article>
      ))}
    </main>
  )
}
