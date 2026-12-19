import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'

export default function Products() {
  const { products, shops } = useStore()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('')
  const shopId = params.get('shop')
  const shopName = id => shops.find(s => s.shopId === id)?.shopName

  const list = products
    .filter(p => (!shopId || p.shopId === shopId) && (!category || p.category === category))
    .filter(p => `${p.name} ${shopName(p.shopId)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort ? (a.rentalPricePerDay - b.rentalPricePerDay) * sort : 0)

  return (
    <>
      <h1>{shopId ? shopName(shopId) : 'Rent winter gear in Kashmir'}</h1>
      <div className="row">
        <input placeholder="Search product or shop" value={q} onChange={e => setQ(e.target.value)} />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {[...new Set(products.map(p => p.category))].map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="">Sort by price</option>
          <option value="1">Low to high</option>
          <option value="-1">High to low</option>
        </select>
        {shopId && <button onClick={() => setParams({})}>Show all shops</button>}
      </div>
      {!list.length && <p>No products match your search.</p>}
      <div className="grid">
        {list.map(p => (
          <Link key={p.productId} to={`/products/${p.productId}`} className="card">
            <h3>{p.name}</h3>
            <p>{shopName(p.shopId)}</p>
            <strong>₹{p.rentalPricePerDay}/day</strong>
          </Link>
        ))}
      </div>
    </>
  )
}
