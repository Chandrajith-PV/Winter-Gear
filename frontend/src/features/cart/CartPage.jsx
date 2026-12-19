import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'

export default function Cart() {
  const { cart, products, shops, setQty } = useStore()
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const today = new Date().toLocaleDateString('en-CA')
  // Both pickup and return days are charged. Agree this rule with your team.
  const days = start && end && end >= start ? (new Date(end) - new Date(start)) / 86400000 + 1 : 0

  const items = cart
    .map((c, index) => ({ ...c, index, product: products.find(p => p.productId === c.productId) }))
    .filter(i => i.product)
  if (!items.length) return <p>Your cart is empty. <Link to="/">Browse products</Link></p>

  const rent = items.reduce((t, i) => t + i.product.rentalPricePerDay * i.qty * days, 0)
  const deposit = items.reduce((t, i) => t + i.product.securityDeposit * i.qty, 0)

  return (
    <>
      <h1>Your cart</h1>
      <div className="row">
        <label>Pickup <input type="date" min={today} value={start} onChange={e => setStart(e.target.value)} /></label>
        <label>Return <input type="date" min={start || today} value={end} onChange={e => setEnd(e.target.value)} /></label>
      </div>
      {shops.filter(s => items.some(i => i.product.shopId === s.shopId)).map(s => (
        <section key={s.shopId} className="card">
          <h3>{s.shopName}</h3>
          {items.filter(i => i.product.shopId === s.shopId).map(i => (
            <div key={i.index} className="row">
              <span>{i.product.name} (size {i.size}) · ₹{i.product.rentalPricePerDay}/day</span>
              <button onClick={() => setQty(i.index, i.qty - 1)}>−</button>
              <span>{i.qty}</span>
              <button onClick={() => setQty(i.index, i.qty + 1)}>+</button>
              <button onClick={() => setQty(i.index, 0)}>Remove</button>
            </div>
          ))}
        </section>
      ))}
      <p>Days: {days || 'select dates'} · Rent: ₹{rent} · Deposit: ₹{deposit}</p>
      <h2>Total: ₹{days ? rent + deposit : '—'}</h2>
      <button disabled>Checkout (added with booking and payments)</button>
    </>
  )
}
