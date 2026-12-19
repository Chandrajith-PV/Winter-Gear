import { useSearchParams } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { CATEGORIES } from '@/models/constants'
import { useProducts } from '@/controllers/product.controller'
import { useShops } from '@/controllers/shop.controller'
import { useDebounced } from '@/controllers/useAsync'
import ProductCard from '@/views/components/ProductCard'
import SearchBar from '@/views/components/SearchBar'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function Products() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const category = params.get('category') || ''
  const shopId = params.get('shopId') || ''
  const [sort, setSort] = useState('relevance')
  const [maxPrice, setMaxPrice] = useState('')
  const dq = useDebounced(q)

  const shops = useShops()
  const { data, loading, error, reload } = useProducts({ q: dq, category, shopId })

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    setParams(next, { replace: true })
  }

  const items = useMemo(() => {
    let list = data?.items ?? []
    if (maxPrice) list = list.filter((p) => p.rentalPricePerDay <= Number(maxPrice))
    if (sort === 'low') list = [...list].sort((a, b) => a.rentalPricePerDay - b.rentalPricePerDay)
    if (sort === 'high') list = [...list].sort((a, b) => b.rentalPricePerDay - a.rentalPricePerDay)
    return list
  }, [data, sort, maxPrice])

  return (
    <div className="container section">
      <h1>Winter gear</h1>
      <p className="muted">Compare daily rental prices across shops.</p>

      <div className="toolbar">
        <SearchBar value={q} onChange={setQ} placeholder="Search boots, jackets, gloves…" />
        <div className="chips">
          <button className={`chip ${!category ? 'active' : ''}`} onClick={() => setParam('category', '')}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} className={`chip ${category === c ? 'active' : ''}`} onClick={() => setParam('category', c)}>{c}</button>
          ))}
        </div>
        <div className="filters">
          <label>Shop
            <select value={shopId} onChange={(e) => setParam('shopId', e.target.value)}>
              <option value="">All shops</option>
              {shops.data?.items.map((s) => <option key={s.shopId} value={s.shopId}>{s.shopName}</option>)}
            </select>
          </label>
          <label>Max price / day
            <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
              <option value="">Any</option>
              <option value="150">Up to ₹150</option>
              <option value="300">Up to ₹300</option>
              <option value="500">Up to ₹500</option>
            </select>
          </label>
          <label>Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="relevance">Relevance</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      {loading ? <Loader /> : error ? <ErrorBox message={error.message} onRetry={reload} /> :
        items.length === 0 ? <Empty title="No products match">Try clearing a filter or searching for something else.</Empty> : (
          <>
            <p className="muted small">{items.length} product{items.length === 1 ? '' : 's'}</p>
            <div className="grid grid-4">{items.map((p) => <ProductCard key={p.productId} product={p} />)}</div>
          </>
        )}
    </div>
  )
}
