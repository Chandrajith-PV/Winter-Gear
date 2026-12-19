import { Routes, Route, Link } from 'react-router-dom'
import { useStore } from './context/StoreContext'
import { logout } from './services/authService'
import Products from './features/products/ProductsPage'
import ProductDetails from './features/products/ProductDetailsPage'
import Shops from './features/shops/ShopsPage'
import Cart from './features/cart/CartPage'
import Auth from './features/auth/AuthPage'

export default function App() {
  const { user, setUser, cart, loading, error } = useStore()
  const count = cart.reduce((n, i) => n + i.qty, 0)
  return (
    <>
      <nav>
        <Link to="/" className="brand">WinterGear</Link>
        <Link to="/">Products</Link>
        <Link to="/shops">Shops</Link>
        <Link to="/cart">Cart ({count})</Link>
        {user
          ? <button onClick={() => logout().then(() => setUser(null))}>Logout {user.name}</button>
          : <Link to="/login">Login</Link>}
      </nav>
      <main>
        {error && <p className="error">{error}</p>}
        {loading ? <p>Loading…</p> : (
          <Routes>
            <Route path="/" element={<Products />} />
            <Route path="/shops" element={<Shops />} />
            <Route path="/products/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/login" element={<Auth />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Routes>
        )}
      </main>
    </>
  )
}
