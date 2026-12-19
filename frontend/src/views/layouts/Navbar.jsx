import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/controllers/AuthContext'
import { useCart } from '@/controllers/CartContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  const onLogout = async () => {
    await logout()
    close()
    navigate('/')
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#0d2b45" />
            <path d="M16 5v22M7 10.5l18 11M25 10.5l-18 11" stroke="#bfe3f8" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="16" cy="16" r="2.6" fill="#e8a33d" />
          </svg>
          WinterGear
        </Link>

        <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/shops" onClick={close}>Shops</NavLink>
          <NavLink to="/products" onClick={close}>Products</NavLink>
          {user?.role === 'CUSTOMER' && <NavLink to="/shop/register" onClick={close}>Open a shop</NavLink>}
          {user?.role === 'SHOP_OWNER' && <NavLink to="/shop/dashboard" onClick={close}>My shop</NavLink>}
          {user?.role === 'ADMIN' && <NavLink to="/admin" onClick={close}>Admin</NavLink>}
          {user && <NavLink to="/bookings" onClick={close}>My bookings</NavLink>}
          <NavLink to="/cart" className="cart-link" onClick={close}>
            Cart{count > 0 && <span className="cart-count">{count}</span>}
          </NavLink>
          {user ? (
            <>
              <NavLink to="/profile" onClick={close}>{user.name?.split(' ')[0] || 'Profile'}</NavLink>
              <button className="btn btn-ghost btn-sm" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
