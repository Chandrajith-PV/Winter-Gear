import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '@/controllers/CartContext'
import { bookingItems } from '@/models/booking'
import { useAvailability, createOrder } from '@/controllers/booking.controller'
import DateRangePicker from '@/views/components/DateRangePicker'
import AvailabilityBadge from '@/views/components/AvailabilityBadge'
import { useAuth } from '@/controllers/AuthContext'
import { Empty } from '@/views/components/State'

export default function Cart() {
  const cart = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const availability = useAvailability(bookingItems(cart.items))
  const [reserving, setReserving] = useState(false)
  const [reserveError, setReserveError] = useState('')
  const availabilityBlocked = availability.loading || !availability.data || availability.data.items.some((item) => !item.available)

  if (cart.items.length === 0) {
    return (
      <div className="container section narrow">
        <Empty title="Your cart is empty">
          <p className="muted">Add winter gear from any shop. Items from different shops can share one cart.</p>
          <Link className="btn btn-primary" to="/products">Browse products</Link>
        </Empty>
      </div>
    )
  }

  const reserve = async () => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/cart' } }); return }
    setReserving(true); setReserveError('')
    try {
      const { order } = await createOrder(bookingItems(cart.items))
      cart.clear()
      navigate(`/orders/${order.orderId}`)
    } catch (e) {
      setReserveError(e.message) // 409: keep the cart so the customer can change dates or quantity
    } finally {
      setReserving(false)
    }
  }

  return (
    <div className="container section">
      <h1>Your cart</h1>
      <div className="cart-layout">
        <div>
          {cart.byShop.map((shop) => (
            <section key={shop.shopId} className="panel cart-shop">
              <div className="row-between">
                <h3><Link to={`/shops/${shop.shopId}`}>{shop.shopName}</Link></h3>
                <span className="muted small">Separate booking</span>
              </div>
              {shop.items.map((i) => (
                <div key={i.id} className="cart-item">
                  <div className="cart-item-main">
                    <Link to={`/products/${i.productId}`}><strong>{i.name}</strong></Link>
                    <span className="muted small">Size {i.size} · ₹{i.rentalPricePerDay}/day · deposit ₹{i.securityDeposit} each</span>
                    <div className="cart-controls">
                      <label>Qty
                        <input type="number" min="1" max="10" value={i.quantity}
                          onChange={(e) => cart.update(i.id, { quantity: Math.max(1, Number(e.target.value) || 1) })} />
                      </label>
                      <DateRangePicker value={{ startDate: i.startDate, endDate: i.endDate }}
                        onChange={(value) => cart.update(i.id, value)} />
                    </div>
                    <AvailabilityBadge result={availability.data?.items?.[cart.items.findIndex((item) => item.id === i.id)]}
                      loading={availability.loading} error={availability.error} />
                  </div>
                  <div className="cart-item-side">
                    <strong>₹{i.total}</strong>
                    <span className="muted small">{i.days} day{i.days === 1 ? '' : 's'}</span>
                    <button className="link-btn" onClick={() => cart.remove(i.id)}>Remove</button>
                  </div>
                </div>
              ))}
              <div className="row-between cart-shop-total">
                <span className="muted">Shop subtotal (rent ₹{shop.rent} + deposit ₹{shop.deposit})</span>
                <strong>₹{shop.rent + shop.deposit}</strong>
              </div>
            </section>
          ))}
        </div>

        <aside className="panel summary">
          <h3>Order summary</h3>
          <dl className="breakdown">
            <div><dt>Rental charges</dt><dd>₹{cart.subtotal}</dd></div>
            <div><dt>Refundable deposits</dt><dd>₹{cart.totalDeposit}</dd></div>
            <div className="total"><dt>Total payable</dt><dd>₹{cart.totalAmount}</dd></div>
          </dl>
          <p className="note">{cart.byShop.length} shop{cart.byShop.length === 1 ? '' : 's'} → {cart.byShop.length} separate booking{cart.byShop.length === 1 ? '' : 's'} under one order.</p>
          <button className="btn btn-accent btn-block" disabled={reserving || cart.hasInvalidDates || availabilityBlocked || Boolean(availability.error)} onClick={reserve}>
            {reserving ? 'Reserving…' : isAuthenticated ? 'Reserve and continue' : 'Log in to reserve'}
          </button>
          {reserveError && <p className="error-text" role="alert">{reserveError}</p>}
          <button className="link-btn center" onClick={cart.clear}>Clear cart</button>
        </aside>
      </div>
    </div>
  )
}
