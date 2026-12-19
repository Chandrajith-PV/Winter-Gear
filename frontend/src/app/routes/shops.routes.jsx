import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import ComingSoon from '@/views/components/ComingSoon'
import ShopRegister from '@/views/pages/shops/ShopRegister'
import ShopDashboard from '@/views/pages/shops/ShopDashboard'
import ShopProfile from '@/views/pages/shops/ShopProfile'

/** Shop management routes. Products and stock pages are built in the next branch. */
const owner = (el) => <ProtectedRoute roles={['SHOP_OWNER']}>{el}</ProtectedRoute>

export default [
  <Route key="shop-register" path="/shop/register" element={<ProtectedRoute><ShopRegister /></ProtectedRoute>} />,
  <Route key="shop-dashboard" path="/shop/dashboard" element={owner(<ShopDashboard />)} />,
  <Route key="shop-profile" path="/shop/profile" element={owner(<ShopProfile />)} />,
  <Route key="shop-products" path="/shop/products" element={owner(<ComingSoon title="Products" />)} />,
  <Route key="shop-stock" path="/shop/stock" element={owner(<ComingSoon title="Stock" />)} />,
]
