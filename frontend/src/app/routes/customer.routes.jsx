import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import Home from '@/views/pages/customer/Home'
import Shops from '@/views/pages/customer/Shops'
import ShopDetail from '@/views/pages/customer/ShopDetail'
import Products from '@/views/pages/customer/Products'
import ProductDetail from '@/views/pages/customer/ProductDetail'
import Cart from '@/views/pages/customer/Cart'
import Login from '@/views/pages/customer/Login'
import Register from '@/views/pages/customer/Register'
import Profile from '@/views/pages/customer/Profile'

// Route registry for this feature area.
export default [
  <Route key="home" path="/" element={<Home />} />,
  <Route key="shops" path="/shops" element={<Shops />} />,
  <Route key="shop" path="/shops/:shopId" element={<ShopDetail />} />,
  <Route key="products" path="/products" element={<Products />} />,
  <Route key="product" path="/products/:productId" element={<ProductDetail />} />,
  <Route key="cart" path="/cart" element={<Cart />} />,
  <Route key="login" path="/login" element={<Login />} />,
  <Route key="register" path="/register" element={<Register />} />,
  <Route key="profile" path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />,
]
