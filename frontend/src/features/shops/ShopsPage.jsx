import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'

export default function Shops() {
  const { shops } = useStore()
  const [q, setQ] = useState('')
  return (
    <>
      <h1>Rental shops</h1>
      <input placeholder="Search by name or location" value={q} onChange={e => setQ(e.target.value)} />
      <div className="grid">
        {shops
          .filter(s => `${s.shopName} ${s.location}`.toLowerCase().includes(q.toLowerCase()))
          .map(s => (
            <Link key={s.shopId} to={`/?shop=${s.shopId}`} className="card">
              <h3>{s.shopName}</h3>
              <p>{s.address}, {s.location}</p>
              <p>{s.contact} · ★ {s.rating}</p>
            </Link>
          ))}
      </div>
    </>
  )
}
