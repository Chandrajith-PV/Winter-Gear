import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useMyShop } from '@/controllers/shopOwner.controller'
import { useMyProducts, shopProductsActions } from '@/controllers/shopProducts.controller'
import { PRODUCT_STATUS } from '@/models/product'
import ProductImage from '@/views/components/ProductImage'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function ShopProducts() {
  const shop = useMyShop()
  if (shop.loading) return <div className="container section"><Loader /></div>
  if (shop.error) return <div className="container section"><ErrorBox message={shop.error.message} onRetry={shop.reload} /></div>
  if (!shop.data) return <Navigate to="/shop/register" replace />
  return <ProductList shop={shop.data} />
}

function ProductList({ shop }) {
  const { data: products, loading, error, reload } = useMyProducts()
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')

  const change = async (product, action) => {
    if (action === 'deactivate' && !window.confirm(`Hide "${product.name}" from customers? You can turn it back on later.`)) return
    setBusyId(product.productId); setActionError('')
    try {
      await (action === 'deactivate' ? shopProductsActions.deactivate(product.productId) : shopProductsActions.reactivate(product))
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally { setBusyId('') }
  }

  return (
    <div className="container section">
      <div className="row-between">
        <h1>Products</h1>
        <Link to="/shop/products/new" className="btn btn-primary">+ Add product</Link>
      </div>
      {shop.approvalStatus !== 'APPROVED' && (
        <p className="note warn">Your shop is {shop.approvalStatus.toLowerCase()}. You can add products now; customers see them once the shop is approved.</p>
      )}
      {actionError && <p className="error-text" role="alert">{actionError}</p>}

      {loading && <Loader />}
      {error && <ErrorBox message={error.message} onRetry={reload} />}
      {products && products.length === 0 && (
        <Empty title="No products yet">
          <p className="muted">Add your first rental item, then set its stock.</p>
        </Empty>
      )}
      {products && products.length > 0 && (
        <div className="owner-list">
          {products.map((p) => {
            const active = p.status === PRODUCT_STATUS.ACTIVE
            return (
              <article key={p.productId} className={`panel owner-product${active ? '' : ' is-inactive'}`}>
                <div className="owner-thumb"><ProductImage product={p} /></div>
                <div className="owner-product-main">
                  <h3>{p.name}</h3>
                  <p className="muted small">
                    <span className="chip chip-sm">{p.category}</span>{' '}
                    <span className={`chip chip-sm ${active ? '' : 'chip-off'}`}>{active ? 'Active' : 'Inactive (hidden)'}</span>
                  </p>
                  <p className="small">₹{p.rentalPricePerDay} / day · deposit ₹{p.securityDeposit}</p>
                  <p className="muted small">Sizes: {p.sizes.join(', ')}</p>
                </div>
                <div className="actions owner-product-actions">
                  <Link to={`/shop/products/${encodeURIComponent(p.productId)}/edit`} className="btn btn-ghost btn-sm">Edit</Link>
                  <button className="btn btn-ghost btn-sm" disabled={busyId === p.productId} onClick={() => change(p, active ? 'deactivate' : 'reactivate')}>
                    {active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
