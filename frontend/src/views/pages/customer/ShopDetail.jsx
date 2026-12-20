import { Link, useParams } from 'react-router-dom'
import { useShop } from '@/controllers/shop.controller'
import { useProducts } from '@/controllers/product.controller'
import ProductCard from '@/views/components/ProductCard'
import { Stars } from '@/views/components/ShopCard'
import { useShopReviews } from '@/controllers/review.controller'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function ShopDetail() {
  const { shopId } = useParams()
  const shop = useShop(shopId)
  const products = useProducts({ shopId })
  const reviews = useShopReviews(shopId)

  if (shop.loading) return <div className="container section"><Loader /></div>
  if (shop.error) return <div className="container section"><ErrorBox message={shop.error.message} /><Link to="/shops">← All shops</Link></div>
  const s = shop.data

  return (
    <div className="container section">
      <Link to="/shops" className="back">← All shops</Link>
      <div className="shop-header">
        <div className="shop-banner big">{s.images?.[0] ? <img src={s.images[0]} alt="" /> : <span>{s.shopName[0]}</span>}</div>
        <div>
          <h1>{s.shopName}</h1>
          <Stars value={s.rating} />
          <p className="muted">📍 {s.address}, {s.location}</p>
          <p className="muted">📞 {s.contact}</p>
        </div>
      </div>
      <h2>Customer reviews</h2>
      {reviews.loading ? <Loader /> : reviews.error ? <p className="muted">Reviews are temporarily unavailable.</p> : reviews.data?.items?.length ? reviews.data.items.map(r => <div className="panel review-card" key={r.reviewId}><strong>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</strong><p>{r.comment || 'No written comment.'}</p><span className="muted small">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span></div>) : <p className="muted">No reviews yet.</p>}
      <h2>Available gear</h2>
      {products.loading ? <Loader /> : products.error ? <ErrorBox message={products.error.message} onRetry={products.reload} /> :
        products.data.items.length === 0 ? <Empty title="No products listed yet" /> : (
          <div className="grid grid-4">{products.data.items.map((p) => <ProductCard key={p.productId} product={p} />)}</div>
        )}
    </div>
  )
}
