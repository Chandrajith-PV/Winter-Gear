import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'

export default function ProductCard({ product }) {
  return (
    <Link to={`/products/${product.productId}`} className="card product-card">
      <ProductImage product={product} />
      <div className="card-body">
        <span className="chip chip-sm">{product.category}</span>
        <h3>{product.name}</h3>
        {product.shopName && <p className="muted">{product.shopName}</p>}
        <p className="price">
          ₹{product.rentalPricePerDay}<small> / day</small>
        </p>
        <p className="muted small">Refundable deposit ₹{product.securityDeposit}</p>
      </div>
    </Link>
  )
}
