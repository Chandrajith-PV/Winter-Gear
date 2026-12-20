import { useEffect, useState } from 'react'
import { createReview } from '@/controllers/review.controller'
import { Link, useParams } from 'react-router-dom'
import { useOrder, cancelOrder } from '@/controllers/booking.controller'
import { bookingStatusLabel, paymentStatusLabel, canCancelOrder, secondsLeft, formatCountdown } from '@/models/booking'
import { qrPayload } from '@/models/payment'
import QrCode from '@/views/components/QrCode'
import { Loader, ErrorBox } from '@/views/components/State'

export default function OrderDetail() {
  const { orderId } = useParams()
  const { data, loading, error, reload } = useOrder(orderId)
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reviewDrafts, setReviewDrafts] = useState({})
  const [reviewMessage, setReviewMessage] = useState('')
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
    const paid = order.paymentStatus === 'PAID'
    if (!window.confirm(paid ? 'Request cancellation? The administrator must review and process the demo refund.' : 'Cancel this order? Your reserved gear will be released.')) return
    setBusy(true); setActionError('')
    try { await cancelOrder(orderId); reload() } catch (e) { setActionError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="container section narrow-wide">
      <h1>Order {order.orderId}</h1>
      <div className="panel">
        <div className="row-between">
          <span className={`chip chip-sm status-${order.orderStatus.toLowerCase()}`}>{order.orderStatus === 'PENDING' ? 'Reserved, waiting for payment' : order.orderStatus === 'CONFIRMED' ? 'Paid and confirmed' : bookingStatusLabel(order.orderStatus)}</span>
          <span className="muted small">{paymentStatusLabel(order.paymentStatus)}</span>
        </div>
        {holding && !expired && <p className="hold-timer" role="status">Reserved for you for <strong>{formatCountdown(left)}</strong>. Pay before it runs out.</p>}
        {expired && <p className="error-text">The reservation has run out. Refresh to see the latest status.</p>}
        {order.orderStatus === 'CANCELLED' && <p className="muted">{order.paymentStatus === 'REFUNDED' ? 'This order was refunded and the gear was released.' : 'This order was cancelled and the gear was released.'}</p>}
        {order.paymentStatus === 'PAID' && <p className="note">Payment received. Show each booking's QR code at the shop for pickup. <Link to={`/orders/${order.orderId}/invoice`}>View invoice</Link></p>}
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
          {b.qrToken && (
            <div className="booking-qr">
              <QrCode text={qrPayload(b)} size={140} label={`QR code for booking ${b.shopBookingId}`} />
              <span className="muted small">Show this at pickup and return</span>
            </div>
          )}
          {b.bookingStatus === 'RETURNED' && <form className="form-grid review-form" onSubmit={async (e) => { e.preventDefault(); setActionError(''); setReviewMessage(''); try { await createReview({ shopBookingId: b.shopBookingId, rating: Number(reviewDrafts[b.shopBookingId]?.rating || 5), comment: reviewDrafts[b.shopBookingId]?.comment || '' }); setReviewMessage(`Review submitted for ${b.shopName}.`); reload() } catch (err) { setActionError(err.message) } }}>
            <h4>Rate {b.shopName}</h4>
            <label>Rating<select value={reviewDrafts[b.shopBookingId]?.rating || '5'} onChange={e => setReviewDrafts(old => ({ ...old, [b.shopBookingId]: { ...old[b.shopBookingId], rating: e.target.value } }))}><option value="5">5 – Excellent</option><option value="4">4 – Good</option><option value="3">3 – Average</option><option value="2">2 – Poor</option><option value="1">1 – Very poor</option></select></label>
            <label>Comment<textarea maxLength={1000} value={reviewDrafts[b.shopBookingId]?.comment || ''} onChange={e => setReviewDrafts(old => ({ ...old, [b.shopBookingId]: { ...old[b.shopBookingId], comment: e.target.value } }))} /></label>
            <button className="btn btn-ghost btn-sm">Submit review</button>
          </form>}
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
        {reviewMessage && <p className="success-text">{reviewMessage}</p>}
        {order.orderStatus === 'CANCELLATION_REQUESTED' && <p className="note">Cancellation requested. The administrator will review the request and process any eligible demo refund.</p>}
        {(holding || (order.paymentStatus === 'PAID' && order.orderStatus === 'CONFIRMED' && data.bookings.every(b => !['COLLECTED','RETURNED'].includes(b.bookingStatus)))) && (
          <div className="row-between order-actions">
            <button className="btn btn-ghost" onClick={cancel} disabled={busy}>{order.paymentStatus === 'PAID' ? 'Request cancellation' : 'Cancel order'}</button>
            {holding && !expired && <Link className="btn btn-accent" to={`/checkout?orderId=${order.orderId}`}>Continue to payment</Link>}
          </div>
        )}
        <Link className="link-btn center" to="/bookings">All my bookings</Link>
      </aside>
    </div>
  )
}
