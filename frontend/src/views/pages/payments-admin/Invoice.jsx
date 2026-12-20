import { Link, useParams } from 'react-router-dom'
import { useInvoice } from '@/controllers/payment.controller'
import { rupees, qrPayload } from '@/models/payment'
import QrCode from '@/views/components/QrCode'
import { Loader, ErrorBox } from '@/views/components/State'

export default function Invoice() {
  const { orderId } = useParams()
  const { data, loading, error, reload } = useInvoice(orderId)
  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.message} onRetry={reload} /></div>
  const { order, bookings, customer, payment } = data

  return (
    <div className="container section narrow-wide invoice">
      <div className="row-between no-print">
        <Link className="link-btn" to={`/orders/${orderId}`}>← Back to order</Link>
        {data.invoiceFileUrl && <a className="btn btn-ghost btn-sm" href={data.invoiceFileUrl} target="_blank" rel="noreferrer">Open S3 invoice</a>}
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <div className="panel invoice-sheet">
        <div className="row-between">
          <h1>Invoice</h1>
          <div className="invoice-meta">
            <strong>{data.invoiceNumber}</strong>
            <span className="muted small">Issued {data.issuedAt ? new Date(data.issuedAt).toLocaleString('en-IN') : '-'}</span>
          </div>
        </div>
        <p className="muted small">Billed to {customer.name || 'Customer'} {customer.email && `(${customer.email})`}</p>
        {bookings.map((b) => (
          <section key={b.shopBookingId} className="invoice-booking">
            <div className="row-between">
              <div>
                <h3>{b.shopName}</h3>
                <p className="muted small">Booking {b.shopBookingId} · pickup {b.pickupDate} · return {b.returnDate}</p>
              </div>
              {b.qrToken && <QrCode text={qrPayload(b)} size={110} label={`QR code for booking ${b.shopBookingId}`} />}
            </div>
            <table className="stock-table">
              <thead><tr><th>Item</th><th>Dates</th><th>Qty</th><th>Rent</th><th>Deposit</th></tr></thead>
              <tbody>
                {b.items.map((i, n) => (
                  <tr key={n}><td>{i.productName} (size {i.size})</td><td>{i.startDate} to {i.endDate} ({i.days}d)</td><td>{i.quantity}</td><td>{rupees(i.rentalAmount)}</td><td>{rupees(i.deposit)}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
        <dl className="breakdown">
          <div><dt>Rental charges</dt><dd>{rupees(order.subtotal)}</dd></div>
          {order.discount > 0 && <div><dt>Discount</dt><dd>-{rupees(order.discount)}</dd></div>}
          <div><dt>Refundable deposits</dt><dd>{rupees(order.totalDeposit)}</dd></div>
          <div className="total"><dt>Total paid</dt><dd>{rupees(order.totalAmount)}</dd></div>
        </dl>
        {payment && <p className="muted small">Payment {payment.paymentId} · reference {payment.gatewayPaymentId} · {payment.status}</p>}
        <p className="note">Deposits are returned after the gear is returned undamaged. Show each booking's QR code at the shop for pickup and return.</p>
      </div>
    </div>
  )
}
