import { useState } from 'react'
import { useAdminStats, useAdminShops, useAdminPayments, useAdminBookings, useAdminCustomers, useAdminProducts, setShopStatus, refundPayment, setCustomerStatus, moderateProduct } from '@/controllers/admin.controller'
import { paymentLabel, shopStatusLabel, rupees, canRefund } from '@/models/payment'
import { bookingStatusLabel } from '@/models/booking'
import { Loader, ErrorBox } from '@/views/components/State'

const TABS = [['overview', 'Overview'], ['shops', 'Shops'], ['customers', 'Customers'], ['products', 'Products'], ['payments', 'Payments'], ['bookings', 'Bookings']]

function Overview() {
  const { data, loading, error, reload } = useAdminStats()
  if (loading) return <Loader />
  if (error) return <ErrorBox message={error.message} onRetry={reload} />
  const n = (obj, key) => obj?.[key] || 0
  const cards = [
    ['Customers', n(data, 'customers')], ['Products', n(data, 'products')], ['Bookings', n(data, 'bookings')],
    ['Revenue (paid)', rupees(data.revenue)], ['Refunded', rupees(data.refunded)],
    ['Shops waiting for review', n(data.shops, 'PENDING')], ['Approved shops', n(data.shops, 'APPROVED')],
    ['Confirmed orders', n(data.orders, 'CONFIRMED')], ['Awaiting payment', n(data.orders, 'PENDING')],
  ]
  const exportCsv = () => { const rows = [['Metric','Value'], ...cards]; const csv = rows.map(row => row.map(v => `"${String(v).replaceAll('"','""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = 'wintergear-admin-report.csv'; a.click(); URL.revokeObjectURL(url) }
  return <><div className="row-between"><h2>Marketplace report</h2><button className="btn btn-ghost btn-sm" onClick={exportCsv}>Export CSV</button></div><div className="admin-stats">{cards.map(([label, value]) => <div key={label} className="panel stat"><span className="muted small">{label}</span><strong>{value}</strong></div>)}</div></>
}

function Shops() {
  const [filter, setFilter] = useState('PENDING')
  const { data, loading, error, reload } = useAdminShops(filter)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const decide = async (shopId, status) => {
    setBusy(shopId); setMessage('')
    try { await setShopStatus(shopId, status); reload() } catch (e) { setMessage(e.message) } finally { setBusy('') }
  }
  return (
    <>
      <div className="chips">
        {['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED', ''].map((s) => <button key={s || 'all'} className={`chip ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>{s ? shopStatusLabel(s) : 'All'}</button>)}
      </div>
      {message && <p className="error-text" role="alert">{message}</p>}
      {loading ? <Loader /> : error ? <ErrorBox message={error.message} onRetry={reload} /> : data.items.length === 0 ? <p className="muted">No shops here.</p> : data.items.map((s) => (
        <section key={s.shopId} className="panel booking-card">
          <div className="row-between">
            <h3>{s.shopName}</h3>
            <span className={`chip chip-sm status-${s.approvalStatus === 'APPROVED' ? 'confirmed' : s.approvalStatus === 'PENDING' ? 'pending' : 'cancelled'}`}>{shopStatusLabel(s.approvalStatus)}</span>
          </div>
          <p className="muted small">{s.location} · {s.address} · {s.contact}</p>
          <div className="row-between order-actions">
            <span className="muted small">Shop {s.shopId}</span>
            <div className="chips">
              {s.approvalStatus !== 'APPROVED' && <button className="btn btn-accent btn-sm" disabled={busy === s.shopId} onClick={() => decide(s.shopId, 'APPROVED')}>Approve</button>}
              {s.approvalStatus === 'PENDING' && <button className="btn btn-ghost btn-sm" disabled={busy === s.shopId} onClick={() => decide(s.shopId, 'REJECTED')}>Reject</button>}
              {s.approvalStatus === 'APPROVED' && <button className="btn btn-ghost btn-sm" disabled={busy === s.shopId} onClick={() => window.confirm('Suspend this shop? It disappears from the site.') && decide(s.shopId, 'SUSPENDED')}>Suspend</button>}
            </div>
          </div>
        </section>
      ))}
    </>
  )
}

function Payments() {
  const { data, loading, error, reload } = useAdminPayments()
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const refund = async (p) => {
    if (!window.confirm(`Refund ${rupees(p.amount)} for order ${p.orderId}? The booking will be cancelled.`)) return
    setBusy(p.paymentId); setMessage('')
    try { await refundPayment(p.paymentId); reload() } catch (e) { setMessage(e.message) } finally { setBusy('') }
  }
  if (loading) return <Loader />
  if (error) return <ErrorBox message={error.message} onRetry={reload} />
  return (
    <>
      {message && <p className="error-text" role="alert">{message}</p>}
      {data.items.length === 0 ? <p className="muted">No payments yet.</p> : (
        <div className="stock-scroll"><table className="stock-table">
          <thead><tr><th>Payment</th><th>Order</th><th>Amount</th><th>Status</th><th /></tr></thead>
          <tbody>{data.items.map((p) => (
            <tr key={p.paymentId}><td>{p.paymentId}</td><td>{p.orderId}</td><td>{rupees(p.amount)}</td><td>{paymentLabel(p.status)}</td>
              <td>{canRefund(p) && <button className="btn btn-ghost btn-sm" disabled={busy === p.paymentId} onClick={() => refund(p)}>Refund</button>}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  )
}

function Customers() {
  const { data, loading, error, reload } = useAdminCustomers()
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const update = async (customer, status) => { setBusy(customer.userId); setMessage(''); try { await setCustomerStatus(customer.userId, status); setMessage(`Customer account ${status.toLowerCase()}.`); reload() } catch (e) { setMessage(e.message) } finally { setBusy('') } }
  if (loading) return <Loader />
  if (error) return <ErrorBox message={error.message} onRetry={reload} />
  return <>{message && <p className="note">{message}</p>}<div className="stock-scroll"><table className="stock-table"><thead><tr><th>Customer</th><th>Email</th><th>Role</th><th>Status</th><th /></tr></thead><tbody>{data.items.map(c => <tr key={c.userId}><td>{c.name || c.userId}</td><td>{c.email}</td><td>{c.role}</td><td>{c.status}</td><td>{c.role !== 'ADMIN' && <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => update(c, c.status === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED')}>{c.status === 'BLOCKED' ? 'Unblock' : 'Block'}</button>}</td></tr>)}</tbody></table></div></>
}

function Products() {
  const { data, loading, error, reload } = useAdminProducts()
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const update = async (product, status) => { setBusy(product.productId); setMessage(''); try { await moderateProduct(product.productId, status); setMessage(`Product ${status.toLowerCase()}.`); reload() } catch (e) { setMessage(e.message) } finally { setBusy('') } }
  if (loading) return <Loader />
  if (error) return <ErrorBox message={error.message} onRetry={reload} />
  return <>{message && <p className="note">{message}</p>}<div className="stock-scroll"><table className="stock-table"><thead><tr><th>Product</th><th>Shop</th><th>Category</th><th>Status</th><th /></tr></thead><tbody>{data.items.map(p => <tr key={p.productId}><td>{p.name}</td><td>{p.shopId}</td><td>{p.category}</td><td>{p.status}</td><td><button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => update(p, p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}>{p.status === 'ACTIVE' ? 'Deactivate' : 'Approve / activate'}</button></td></tr>)}</tbody></table></div></>
}

function Bookings() {
  const { data, loading, error, reload } = useAdminBookings()
  if (loading) return <Loader />
  if (error) return <ErrorBox message={error.message} onRetry={reload} />
  if (data.items.length === 0) return <p className="muted">No bookings yet.</p>
  return (
    <div className="stock-scroll"><table className="stock-table">
      <thead><tr><th>Booking ID</th><th>Shop</th><th>Dates</th><th>Amount</th><th>Rental status</th><th>Shop decision</th><th>Order</th><th>Payment</th></tr></thead>
      <tbody>{data.items.map((b) => (
        <tr key={b.shopBookingId}><td>{b.shopBookingId}</td><td>{b.shopName}</td><td>{b.pickupDate} to {b.returnDate}</td><td>{rupees(b.rentalAmount + b.securityDeposit)}</td><td>{bookingStatusLabel(b.bookingStatus)}</td><td>{b.shopDecisionStatus || 'Awaiting decision'}</td><td>{b.orderStatus === 'CANCELLATION_REQUESTED' ? 'Cancellation requested' : b.orderStatus}</td><td>{paymentLabel(b.paymentStatus)}</td></tr>
      ))}</tbody>
    </table></div>
  )
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview')
  return (
    <div className="container section">
      <h1>Admin dashboard</h1>
      <div className="chips admin-tabs" role="tablist">
        {TABS.map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} className={`chip ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <div className="admin-body">
        {tab === 'overview' && <Overview />}
        {tab === 'shops' && <Shops />}
        {tab === 'customers' && <Customers />}
        {tab === 'products' && <Products />}
        {tab === 'payments' && <Payments />}
        {tab === 'bookings' && <Bookings />}
      </div>
    </div>
  )
}
