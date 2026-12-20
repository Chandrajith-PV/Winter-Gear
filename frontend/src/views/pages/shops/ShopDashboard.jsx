import { Link, Navigate } from 'react-router-dom'
import { useMyShop } from '@/controllers/shopOwner.controller'
import { Loader, ErrorBox } from '@/views/components/State'

const STATUS = {
  PENDING: { label: 'Pending approval', text: 'An administrator is reviewing your shop. Customers cannot see it yet.' },
  APPROVED: { label: 'Approved', text: 'Your shop is live and visible to customers.' },
  REJECTED: { label: 'Rejected', text: 'Your shop was not approved. Update your details and save to submit it again.' },
}

export default function ShopDashboard() {
  const { data: shop, loading, error, reload } = useMyShop()

  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.message} onRetry={reload} /></div>
  if (!shop) return <Navigate to="/shop/register" replace />
  const status = STATUS[shop.approvalStatus] || STATUS.PENDING

  return (
    <div className="container section">
      <h1>Shop dashboard</h1>
      <div className={`status-banner status-${shop.approvalStatus.toLowerCase()}`}>
        <strong>{status.label}</strong>
        <span>{status.text}</span>
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="row-between">
            <h2>{shop.shopName}</h2>
            <Link to="/shop/profile" className="btn btn-ghost btn-sm">Edit profile</Link>
          </div>
          <p className="muted">📍 {shop.address}, {shop.location}</p>
          <p className="muted">📞 {shop.contact}</p>
          {shop.images?.length > 0 ? (
            <div className="uploader-grid">
              {shop.images.map((url, i) => <div key={i} className="uploader-thumb"><img src={url} alt={`${shop.shopName} ${i + 1}`} /></div>)}
            </div>
          ) : <p className="note">No photos yet. Add some from Edit profile.</p>}
        </section>

        <aside className="dash-links">
          <Link to="/shop/products" className="panel dash-link"><strong>Products</strong><span className="muted">Add and edit your rental items</span></Link>
          <Link to="/shop/stock" className="panel dash-link"><strong>Stock</strong><span className="muted">Set how many of each item you own</span></Link>
          <Link to="/shop/bookings" className="panel dash-link"><strong>Bookings and returns</strong><span className="muted">Accept reservations, scan pickup/return QR codes and record damage</span></Link>
        </aside>
      </div>
    </div>
  )
}
