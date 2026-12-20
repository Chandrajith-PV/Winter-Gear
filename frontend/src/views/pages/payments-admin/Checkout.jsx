import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useOrder } from '@/controllers/booking.controller'
import { startPayment, mockGatewaySuccess, mockGatewayFailure, usesMockGateway } from '@/controllers/payment.controller'
import { canCancelOrder, secondsLeft, formatCountdown } from '@/models/booking'
import { rupees } from '@/models/payment'
import { Loader, ErrorBox, Empty } from '@/views/components/State'
import { useEffect } from 'react'

export default function Checkout() {
  const [params] = useSearchParams()
  const orderId = params.get('orderId')
  const navigate = useNavigate()
  const { data, loading, error, reload } = useOrder(orderId || '')
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [session, setSession] = useState(null) // mock gateway panel is shown once a session exists

  const order = data?.order
  const payable = canCancelOrder(order) // PENDING + unpaid
  useEffect(() => {
    if (!payable) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [payable])

  if (!orderId) return <div className="container section narrow"><Empty title="No order to pay"><Link className="btn btn-primary" to="/cart">Go to cart</Link></Empty></div>
  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.status === 404 ? 'We could not find that order.' : error.message} onRetry={reload} /></div>

  const left = secondsLeft(order, now)
  const done = () => navigate(`/orders/${orderId}`, { replace: true })

  if (order.paymentStatus === 'PAID') { done(); return null }
  if (!payable || left === 0) {
    return (
      <div className="container section narrow">
        <Empty title={order.orderStatus === 'CANCELLED' ? 'This order was cancelled' : 'Your reservation has run out'}>
          <p className="muted">The gear was released. Add it to your cart again to book.</p>
          <Link className="btn btn-primary" to="/cart">Back to cart</Link>
        </Empty>
      </div>
    )
  }

  const pay = async () => {
    setBusy(true); setMessage('')
    try {
      const created = await startPayment(orderId)
      setSession(created)
    } catch (e) {
      setMessage(e.message)
      if (!e.dismissed) reload()
    } finally {
      setBusy(false)
    }
  }

  const mockPay = async (success) => {
    setBusy(true); setMessage('')
    try {
      if (success) { await mockGatewaySuccess(session); done() } else { await mockGatewayFailure(session); setSession(null); setMessage('Payment failed: card declined (demo). You can try again.') }
    } catch (e) { setMessage(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="container section narrow-wide">
      <h1>Pay for order {order.orderId}</h1>
      <p className="hold-timer" role="status">Your gear is reserved for <strong>{formatCountdown(left)}</strong>.</p>
      <div className="panel">
        {data.bookings.map((b) => (
          <div key={b.shopBookingId} className="checkout-line">
            <strong>{b.shopName}</strong>
            <span className="muted small">{b.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}</span>
            <span className="muted small">Rent {rupees(b.rentalAmount)} + deposit {rupees(b.securityDeposit)}</span>
          </div>
        ))}
        <dl className="breakdown">
          <div><dt>Rental charges</dt><dd>{rupees(order.subtotal)}</dd></div>
          <div><dt>Refundable deposits</dt><dd>{rupees(order.totalDeposit)}</dd></div>
          <div className="total"><dt>Total payable</dt><dd>{rupees(order.totalAmount)}</dd></div>
        </dl>
        {message && <p className="error-text" role="alert">{message}</p>}

        {session ? (
          <div className="mock-gateway">
            <h3>WinterGear demo payment</h3>
            <p className="note">Simulation only. No real payment is processed or money collected.</p>
            <div className="row-between order-actions">
              <button className="btn btn-ghost" disabled={busy} onClick={() => mockPay(false)}>Simulate failure</button>
              <button className="btn btn-accent" disabled={busy} onClick={() => mockPay(true)}>{busy ? 'Processing…' : `Pay ${rupees(order.totalAmount)}`}</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-accent btn-block" disabled={busy} onClick={pay}>{busy ? 'Starting payment…' : `Pay ${rupees(order.totalAmount)}`}</button>
        )}
        {!session && <p className="note">Demo mode: no payment provider is contacted and no real money is collected.</p>}
        <Link className="link-btn center" to={`/orders/${orderId}`}>Back to order</Link>
      </div>
    </div>
  )
}
