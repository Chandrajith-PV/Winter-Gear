import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useOrder, cancelOrder } from '@/controllers/booking.controller'
import { bookingStatusLabel, paymentStatusLabel, canCancelOrder, secondsLeft, formatCountdown } from '@/models/booking'
import { Loader, ErrorBox } from '@/views/components/State'

export default function OrderDetail() {
  const { orderId } = useParams()
  const { data, loading, error, reload } = useOrder(orderId)
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const order = data?.order
  const holding = canCancelOrder(order)

  useEffect(() => {
    if (!holding) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [holding])

  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.status === 404 ? 'We could not find that order.' : error.message} onRetry={reload} /></div>

  const left = secondsLeft(order, now)
  const expired = holding && left === 0

  const cancel = async () => {
    if (!window.confirm('Cancel this order? Your reserved gear will be released.')) return
    setBusy(true); setActionError('')
    try { await cancelOrder(orderId); reload() } catch (e) { setActionError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="container section narrow-wide">
      <h1>Order {order.orderId}</h1>
      <div className="panel">
        <div className="row-between">
          <span className={`chip chip-sm status-${order.orderStatus.toLowerCase()}`}>{order.orderStatus === 'PENDING' ? 'Reserved, waiting for payment' : bookingStatusLabel(order.orderStatus)}</span>
          <span className="muted small">{paymentStatusLabel(order.paymentStatus)}</span>
        </div>
        {holding && !expired && <p className="hold-timer" role="status">Reserved for you for <strong>{formatCountdown(left)}</strong>. Pay before it runs out.</p>}
        {expired && <p className="error-text">The reservation has run out. Refresh to see the latest status.</p>}
        {order.orderStatus === 'CANCELLED' && <p className="muted">This order was cancelled and the gear was released.</p>}
      </div>

      {data.bookings.map((b) => (
        <section key={b.shopBookingId} className="panel booking-card">
          <div className="row-between">
            <h3>{b.shopName}</h3>
            <span className={`chip chip-sm status-${b.bookingStatus.toLowerCase()}`}>{bookingStatusLabel(b.bookingStatus)}</span>
          </div>
          <p className="muted small">Booking {b.shopBookingId} · pickup {b.pickupDate} · return {b.returnDate}</p>
          <ul className="booking-items">
            {b.items.map((i, n) => (
              <li key={n}><strong>{i.productName}</strong> · size {i.size} · qty {i.quantity} · {i.startDate} to {i.endDate} ({i.days} day{i.days === 1 ? '' : 's'}) · ₹{i.rentalAmount} + deposit ₹{i.deposit}</li>
            ))}
          </ul>
        </section>
      ))}

      <aside className="panel">
        <dl className="breakdown">
          <div><dt>Rental charges</dt><dd>₹{order.subtotal}</dd></div>
          {order.discount > 0 && <div><dt>Discount</dt><dd>-₹{order.discount}</dd></div>}
          <div><dt>Refundable deposits</dt><dd>₹{order.totalDeposit}</dd></div>
          <div className="total"><dt>Total</dt><dd>₹{order.totalAmount}</dd></div>
        </dl>
        {actionError && <p className="error-text">{actionError}</p>}
        {holding && (
          <div className="row-between order-actions">
            <button className="btn btn-ghost" onClick={cancel} disabled={busy}>Cancel order</button>
            {!expired && <Link className="btn btn-accent" to={`/checkout?orderId=${order.orderId}`}>Continue to payment</Link>}
          </div>
        )}
        <Link className="link-btn center" to="/bookings">All my bookings</Link>
      </aside>
    </div>
  )
}
