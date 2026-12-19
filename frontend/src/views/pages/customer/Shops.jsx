import { useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { LOCATIONS } from '@/models/constants'
import { useShops } from '@/controllers/shop.controller'
import { useDebounced } from '@/controllers/useAsync'
import ShopCard from '@/views/components/ShopCard'
import SearchBar from '@/views/components/SearchBar'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function Shops() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const location = params.get('location') || ''
  const dq = useDebounced(q)

  const { data, loading, error, reload } = useShops({ q: dq, location })

  const setLocation = (l) => {
    const next = new URLSearchParams(params)
    l ? next.set('location', l) : next.delete('location')
    setParams(next, { replace: true })
  }

  return (
    <div className="container section">
      <h1>Rental shops</h1>
      <p className="muted">Local shops renting winter gear across Kashmir.</p>
      <div className="toolbar">
        <SearchBar value={q} onChange={setQ} placeholder="Search by shop name or area" />
        <div className="chips">
          <button className={`chip ${!location ? 'active' : ''}`} onClick={() => setLocation('')}>All locations</button>
          {LOCATIONS.map((l) => (
            <button key={l} className={`chip ${location === l ? 'active' : ''}`} onClick={() => setLocation(l)}>{l}</button>
          ))}
        </div>
      </div>
      {loading ? <Loader /> : error ? <ErrorBox message={error.message} onRetry={reload} /> :
        data.items.length === 0 ? <Empty title="No shops found">Try a different name or location.</Empty> : (
          <div className="grid grid-3">{data.items.map((s) => <ShopCard key={s.shopId} shop={s} />)}</div>
        )}
    </div>
  )
}
