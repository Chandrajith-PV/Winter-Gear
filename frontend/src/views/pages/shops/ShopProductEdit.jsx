import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useMyShop } from '@/controllers/shopOwner.controller'
import { useMyProducts, shopProductsActions } from '@/controllers/shopProducts.controller'
import { productToForm } from '@/models/product'
import ProductForm from '@/views/pages/shops/ProductForm'
import { Loader, ErrorBox } from '@/views/components/State'

/** Route /shop/products/new (no productId) and /shop/products/:productId/edit. */
export default function ShopProductEdit() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const shop = useMyShop()
  const products = useMyProducts(!!shop.data)

  if (shop.loading || (shop.data && products.loading)) return <div className="container section"><Loader /></div>
  if (shop.error) return <div className="container section"><ErrorBox message={shop.error.message} onRetry={shop.reload} /></div>
  if (!shop.data) return <Navigate to="/shop/register" replace />
  if (products.error) return <div className="container section"><ErrorBox message={products.error.message} onRetry={products.reload} /></div>

  const product = productId ? products.data.find((p) => p.productId === productId) : null
  if (productId && !product) {
    return (
      <div className="container narrow section">
        <ErrorBox message="That product was not found in your shop." />
        <p className="center"><Link to="/shop/products" className="btn btn-ghost btn-sm">Back to products</Link></p>
      </div>
    )
  }

  return (
    <div className="container narrow section">
      <p className="small"><Link to="/shop/products">← Back to products</Link></p>
      <h1>{product ? 'Edit product' : 'Add a product'}</h1>
      <ProductForm
        initial={product ? productToForm(product) : undefined}
        submitLabel={product ? 'Save changes' : 'Add product'}
        onSubmit={async (values) => {
          if (product) await shopProductsActions.update(product.productId, values)
          else await shopProductsActions.create(values)
          navigate('/shop/products')
        }}
      />
    </div>
  )
}
