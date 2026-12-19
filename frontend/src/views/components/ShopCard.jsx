import { Link } from 'react-router-dom'

export function Stars({ value }) {
  return <span className="stars" title={`${value} out of 5`}>★ {Number(value).toFixed(1)}</span>
}

export default function ShopCard({ shop }) {
  const initials = shop.shopName.split(' ').slice(0, 2).map((w) => w[0]).join('')
  return (
    <Link to={`/shops/${shop.shopId}`} className="card shop-card">
      <div className="shop-banner">
        {shop.images?.[0] ? <img src={shop.images[0]} alt="" loading="lazy" /> : <span>{initials}</span>}
      </div>
      <div className="card-body">
        <h3>{shop.shopName}</h3>
        <p className="muted">📍 {shop.address}, {shop.location}</p>
        <div className="row-between">
          <Stars value={shop.rating} />
          <span className="link-arrow">View shop →</span>
        </div>
      </div>
    </Link>
  )
}
