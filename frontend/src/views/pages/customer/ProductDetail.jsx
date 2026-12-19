import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { useProduct } from '@/controllers/product.controller'
import { useCart } from '@/controllers/CartContext'
import { rentalDays, todayISO } from '@/models/cart'
import ProductImage from '@/views/components/ProductImage'
import { Loader, ErrorBox } from '@/views/components/State'

export default function ProductDetail() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const cart = useCart()
  const { data: p, loading, error } = useProduct(productId)

  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [startDate, setStartDate] = useState(todayISO())
  const [endDate, setEndDate] = useState(todayISO())
  const [added, setAdded] = useState(false)

  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.message} /><Link to="/products">← All products</Link></div>

  const chosenSize = size || (p.sizes.length === 1 ? p.sizes[0] : '')
  const days = rentalDays(startDate, endDate)
  const rent = p.rentalPricePerDay * days * quantity
  const deposit = p.securityDeposit * quantity
  const valid = chosenSize && days > 0 && quantity > 0

  const addToCart = (goToCart) => {
    cart.add({
      productId: p.productId,
      shopId: p.shopId,
      shopName: p.shopName,
      name: p.name,
      category: p.category,
      size: chosenSize,
      quantity,
      startDate,
      endDate,
      rentalPricePerDay: p.rentalPricePerDay,
      securityDeposit: p.securityDeposit,
    })
    if (goToCart) navigate('/cart')
    else { setAdded(true); setTimeout(() => setAdded(false), 2000) }
  }

  return (
    <div className="container section">
      <Link to="/products" className="back">← All products</Link>
      <div className="detail">
        <ProductImage product={p} className="detail-img" />
        <div>
          <span className="chip chip-sm">{p.category}</span>
          <h1>{p.name}</h1>
          <p className="muted">Offered by <Link to={`/shops/${p.shopId}`}>{p.shopName}</Link>{p.shopLocation && ` · ${p.shopLocation}`}</p>
          <p className="price big">₹{p.rentalPricePerDay}<small> / day</small></p>
          <p className="muted">Refundable security deposit: ₹{p.securityDeposit}</p>
          <p className="desc">{p.description}</p>

          <div className="panel">
            <h3>Plan your rental</h3>
            <div className="form-grid">
              <label>Size
                <select value={chosenSize} onChange={(e) => setSize(e.target.value)}>
                  <option value="">Select size</option>
                  {p.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>Quantity
                <input type="number" min="1" max="10" value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} />
              </label>
              <label>Pickup date
                <input type="date" min={todayISO()} value={startDate}
                  onChange={(e) => { setStartDate(e.target.value); if (e.target.value > endDate) setEndDate(e.target.value) }} />
              </label>
              <label>Return date
                <input type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </label>
            </div>

            <dl className="breakdown">
              <div><dt>Rental ({days} day{days === 1 ? '' : 's'} × {quantity})</dt><dd>₹{rent}</dd></div>
              <div><dt>Security deposit (refundable)</dt><dd>₹{deposit}</dd></div>
              <div className="total"><dt>Total payable</dt><dd>₹{rent + deposit}</dd></div>
            </dl>
            <p className="note">Stock for your dates is confirmed at booking time.</p>

            <div className="actions">
              <button className="btn btn-primary" disabled={!valid} onClick={() => addToCart(false)}>{added ? '✓ Added' : 'Add to cart'}</button>
              <button className="btn btn-accent" disabled={!valid} onClick={() => addToCart(true)}>Rent now</button>
            </div>
            {!chosenSize && <p className="note">Choose a size to continue.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
