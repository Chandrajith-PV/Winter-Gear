import { Navigate, useNavigate } from 'react-router-dom'
import { useMyShop, shopOwnerActions } from '@/controllers/shopOwner.controller'
import ShopForm from '@/views/pages/shops/ShopForm'
import { Loader, ErrorBox } from '@/views/components/State'

export default function ShopProfile() {
  const navigate = useNavigate()
  const { data: shop, loading, error, reload } = useMyShop()

  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.message} onRetry={reload} /></div>
  if (!shop) return <Navigate to="/shop/register" replace />

  return (
    <div className="container narrow section">
      <h1>Edit shop profile</h1>
      <ShopForm
        initial={shop}
        submitLabel="Save changes"
        onSubmit={async (values) => { await shopOwnerActions.update(values); navigate('/shop/dashboard') }}
      />
    </div>
  )
}
