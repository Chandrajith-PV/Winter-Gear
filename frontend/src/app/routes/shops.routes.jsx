import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import ShopRegister from '@/views/pages/shops/ShopRegister'
import ShopDashboard from '@/views/pages/shops/ShopDashboard'
import ShopProfile from '@/views/pages/shops/ShopProfile'
import ShopProducts from '@/views/pages/shops/ShopProducts'
import ShopProductEdit from '@/views/pages/shops/ShopProductEdit'
import ShopStock from '@/views/pages/shops/ShopStock'
import ShopBookings from '@/views/pages/shops/ShopBookings'

/** Shop management routes: registration, profile, products and stock. */
const owner = (el) => <ProtectedRoute roles={['SHOP_OWNER']}>{el}</ProtectedRoute>

export default [
  <Route key="shop-register" path="/shop/register" element={<ProtectedRoute><ShopRegister /></ProtectedRoute>} />,
  <Route key="shop-dashboard" path="/shop/dashboard" element={owner(<ShopDashboard />)} />,
  <Route key="shop-profile" path="/shop/profile" element={owner(<ShopProfile />)} />,
  <Route key="shop-products" path="/shop/products" element={owner(<ShopProducts />)} />,
  <Route key="shop-product-new" path="/shop/products/new" element={owner(<ShopProductEdit />)} />,
  <Route key="shop-product-edit" path="/shop/products/:productId/edit" element={owner(<ShopProductEdit />)} />,
  <Route key="shop-stock" path="/shop/stock" element={owner(<ShopStock />)} />,
  <Route key="shop-bookings" path="/shop/bookings" element={owner(<ShopBookings />)} />,
]
