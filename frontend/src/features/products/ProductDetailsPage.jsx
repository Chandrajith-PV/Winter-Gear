import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'

export default function ProductDetails() {
  const { id } = useParams()
  const { products, shops, addToCart } = useStore()
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [msg, setMsg] = useState('')
  const p = products.find(x => x.productId === id)
  if (!p) return <p>Product not found.</p>
  const shop = shops.find(s => s.shopId === p.shopId)

  const add = () => {
    addToCart(p.productId, size || p.sizes[0], Math.max(1, qty))
    setMsg('Added to cart')
  }
  return (
    <div className="card">
      {p.images[0] && <img src={p.images[0]} alt={p.name} />}
      <h1>{p.name}</h1>
      <p>{p.description}</p>
      <p>{shop?.shopName}, {shop?.location}</p>
      <p><strong>₹{p.rentalPricePerDay}/day</strong> · Deposit ₹{p.securityDeposit}</p>
      <div className="row">
        <select value={size} onChange={e => setSize(e.target.value)}>
          {p.sizes.map(s => <option key={s}>{s}</option>)}
        </select>
        <input type="number" min="1" value={qty} onChange={e => setQty(Number(e.target.value))} />
        <button onClick={add}>Add to cart</button>
      </div>
      <p>{msg}</p>
    </div>
  )
}
