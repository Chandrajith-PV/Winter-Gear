import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { summarise } from '@/models/cart'

const CartContext = createContext(null)
export const useCart = () => useContext(CartContext)

const STORAGE_KEY = 'wg_cart_v1'

function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      // identical product + size + dates -> merge quantity
      const same = state.find(
        (i) =>
          i.productId === action.item.productId &&
          i.size === action.item.size &&
          i.startDate === action.item.startDate &&
          i.endDate === action.item.endDate
      )
      if (same) return state.map((i) => (i === same ? { ...i, quantity: i.quantity + action.item.quantity } : i))
      return [...state, { ...action.item, id: crypto.randomUUID() }]
    }
    case 'update':
      return state.map((i) => (i.id === action.id ? { ...i, ...action.patch } : i))
    case 'remove':
      return state.filter((i) => i.id !== action.id)
    case 'clear':
      return []
    default:
      return state
  }
}

const load = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [] } catch { return [] }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], load)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) } catch { /* storage unavailable */ }
  }, [items])

  const value = useMemo(
    () => ({
      ...summarise(items), // items (priced), byShop, count, subtotal, totalDeposit, totalAmount, hasInvalidDates
      add: (item) => dispatch({ type: 'add', item }),
      update: (id, patch) => dispatch({ type: 'update', id, patch }),
      remove: (id) => dispatch({ type: 'remove', id }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [items]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
