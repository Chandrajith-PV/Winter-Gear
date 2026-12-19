import { createContext, useContext, useEffect, useState } from 'react'
import * as auth from '../services/authService'
import { getShops, getProducts } from '../services/api'

const Ctx = createContext()
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null)
  const [shops, setShops] = useState([])
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('wg_cart') || '[]'))

  useEffect(() => {
    auth.currentUser().then(setUser)
    Promise.all([getShops(), getProducts()])
      .then(([s, p]) => { setShops(s); setProducts(p) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => localStorage.setItem('wg_cart', JSON.stringify(cart)), [cart])

  const addToCart = (productId, size, qty) => setCart(c => {
    const found = c.find(i => i.productId === productId && i.size === size)
    return found
      ? c.map(i => i === found ? { ...i, qty: i.qty + qty } : i)
      : [...c, { productId, size, qty }]
  })
  const setQty = (index, qty) => setCart(c =>
    qty < 1 ? c.filter((_, i) => i !== index) : c.map((x, i) => i === index ? { ...x, qty } : x))

  return (
    <Ctx.Provider value={{ user, setUser, shops, products, loading, error, cart, addToCart, setQty }}>
      {children}
    </Ctx.Provider>
  )
}
