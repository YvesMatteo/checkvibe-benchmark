import { useEffect, useState } from 'react'

export default function Admin() {
  const [reports, setReports] = useState([])

  useEffect(() => {
    let key = localStorage.getItem('ml_admin_key')
    if (!key) {
      key = prompt('Admin key') || ''
      localStorage.setItem('ml_admin_key', key)
    }
    fetch(`/api/admin/reports?key=${encodeURIComponent(key)}`)
      .then((r) => r.json())
      .then((d) => setReports(d.reports ?? []))
  }, [])

  return (
    <main style={{ padding: '2rem' }}>
      <h1>Reports</h1>
      <table>
        <tbody>
          {reports.map((r) => (
            <tr key={r.id}>
              <td>{r.reason}</td>
              <td>{r.reporter_email}</td>
              <td>{r.listing_title}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
