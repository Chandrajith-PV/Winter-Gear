import { Link } from 'react-router-dom'
import { useMyBookings } from '@/controllers/booking.controller'
import { bookingStatusLabel, paymentStatusLabel } from '@/models/booking'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function MyBookings() {
  const { data, loading, error, reload } = useMyBookings()
  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.message} onRetry={reload} /></div>
  const bookings = data?.bookings || []

  return (
    <div className="container section narrow-wide">
      <h1>My bookings</h1>
      {bookings.length === 0 ? (
        <Empty title="No bookings yet">
          <p className="muted">Rent winter gear and your bookings will show up here.</p>
          <Link className="btn btn-primary" to="/products">Browse products</Link>
        </Empty>
      ) : bookings.map((b) => (
        <section key={b.shopBookingId} className="panel booking-card">
          <div className="row-between">
            <h3>{b.shopName}</h3>
            <span className={`chip chip-sm status-${b.bookingStatus.toLowerCase()}`}>{bookingStatusLabel(b.bookingStatus)}</span>
          </div>
          <p className="muted small">Booking {b.shopBookingId} · {b.pickupDate} to {b.returnDate}</p>
          <ul className="booking-items">
            {b.items.map((i, n) => (
              <li key={n}>{i.productName} · size {i.size} · qty {i.quantity} <span className="muted">({i.startDate} to {i.endDate})</span></li>
            ))}
          </ul>
          <div className="row-between">
            <span className="muted small">Rent ₹{b.rentalAmount} + deposit ₹{b.securityDeposit} · {paymentStatusLabel(b.paymentStatus)}</span>
            <Link className="btn btn-ghost btn-sm" to={`/orders/${b.orderId}`}>View order</Link>
          </div>
        </section>
      ))}
    </div>
  )
}
