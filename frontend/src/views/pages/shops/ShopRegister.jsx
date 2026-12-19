import { Navigate, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '@/controllers/AuthContext'
import { useMyShop, shopOwnerActions } from '@/controllers/shopOwner.controller'
import ShopForm from '@/views/pages/shops/ShopForm'
import { Loader } from '@/views/components/State'

export default function ShopRegister() {
  const { role, logout } = useAuth()
  const navigate = useNavigate()
  const [done, setDone] = useState(false)
  // Only existing shop owners can have a shop to look up
  const mine = useMyShop(role === 'SHOP_OWNER')

  if (mine.loading) return <div className="container section"><Loader /></div>
  if (mine.data) return <Navigate to="/shop/dashboard" replace />

  if (done) {
    return (
      <div className="container narrow section">
        <div className="panel center">
          <h1>Shop submitted</h1>
          <p>Your shop is now <strong>pending approval</strong> by an administrator. You will see it in the shop dashboard.</p>
          <p className="note">Your account was upgraded to a shop owner account. Log out and log in again to open your dashboard.</p>
          <button className="btn btn-primary" onClick={async () => { await logout(); navigate('/login', { state: { from: '/shop/dashboard' } }) }}>
            Log out and sign in again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container narrow section">
      <h1>Open your shop</h1>
      <p className="muted">Tell tourists where to find your winter gear. An administrator reviews every new shop before it goes live.</p>
      <ShopForm submitLabel="Submit shop for approval" onSubmit={async (values) => { await shopOwnerActions.register(values); setDone(true) }} />
    </div>
  )
}
