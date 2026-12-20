import seed from '../../../../shared/seed-data.json'
import { dateRange } from '@/models/stock'
import { auth } from '@/services/auth.service'
import { bookingItems, MAX_LINES, MAX_QUANTITY, MAX_RENTAL_DAYS, validateBookingRange } from '@/models/booking'

const STOCK_KEY = 'wg_mock_inventory'
const PRODUCTS_KEY = 'wg_mock_products'
const ORDERS_KEY = 'wg_mock_orders'
const BOOKINGS_KEY = 'wg_mock_bookings'
const HOLD_MS = 15 * 60000
const SEEDED_STOCK = 5
const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms))
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const seededIds = new Set(seed.products.map((p) => p.productId))
const shops = new Map(seed.shops.map((s) => [s.shopId, s]))

export function readStockRange(stockKey, from, to) {
  const records = read(STOCK_KEY, {})[stockKey] || {}
  return dateRange(from, to).map((date) => records[date] || null)
}

export function readStock(stockKey, from, to) {
  return readStockRange(stockKey, from, to)
}

const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))
const newId = (prefix) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
const fail = (message, status) => Object.assign(new Error(message), { status })
const me = async () => {
  const user = await auth.current()
  if (!user) throw fail('Please log in.', 401)
  return user
}

/** Adds (+) or returns (-) held stock. Seeded products with no stock rows start from 5 per date, like checkAvailability. */
function moveStock(items, direction) {
  const inventory = read(STOCK_KEY, {})
  const now = new Date().toISOString()
  const emptyAtStart = new Set(items.filter((i) => seededIds.has(i.productId) && Object.keys(inventory[i.stockKey] || {}).length === 0).map((i) => i.stockKey))
  for (const item of items) {
    const rows = inventory[item.stockKey] ||= {}
    for (const date of dateRange(item.startDate, item.endDate)) {
      if (!rows[date] && emptyAtStart.has(item.stockKey)) {
        rows[date] = { stockKey: item.stockKey, rentalDate: date, totalQuantity: SEEDED_STOCK, reservedQuantity: 0, rentedQuantity: 0, availableQuantity: SEEDED_STOCK }
      }
      const row = rows[date]
      if (!row) continue
      row.reservedQuantity = Math.max(0, Number(row.reservedQuantity || 0) + direction * item.quantity)
      row.availableQuantity = Number(row.availableQuantity || 0) - direction * item.quantity
      row.updatedAt = now
    }
  }
  write(STOCK_KEY, inventory)
}

/** Used by mock refunds: put held stock back. */
export const returnMockStock = (items) => moveStock(items, -1)

/** Cancels unpaid orders whose 15 minute hold has passed (the real backend does this in expirePendingOrders). */
function expireHolds() {
  const orders = read(ORDERS_KEY, {})
  const bookings = read(BOOKINGS_KEY, [])
  const now = new Date().toISOString()
  let changed = false
  for (const order of Object.values(orders)) {
    if (order.orderStatus === 'PENDING' && order.paymentStatus === 'PENDING' && order.reservationExpiresAt < now) {
      moveStock(bookings.filter((b) => b.orderId === order.orderId).flatMap((b) => b.items), -1)
      order.orderStatus = 'CANCELLED'
      for (const b of bookings) if (b.orderId === order.orderId) b.bookingStatus = 'CANCELLED'
      changed = true
    }
  }
  if (changed) { write(ORDERS_KEY, orders); write(BOOKINGS_KEY, bookings) }
}

export const mockBooking = {
  async createOrder(rawItems) {
    const user = await me()
    expireHolds()
    const check = await mockBooking.checkAvailability(rawItems)
    const items = bookingItems(rawItems)
    const bad = check.items.findIndex((r) => !r.available)
    const products = new Map([...seed.products, ...read(PRODUCTS_KEY, [])].map((p) => [p.productId, p]))
    if (bad !== -1) {
      const p = products.get(items[bad].productId)
      throw fail(`${p?.name || items[bad].productId} (size ${items[bad].size}): ${check.items[bad].reason || 'Not available'}`, 409)
    }
    const nowISO = new Date().toISOString()
    const orderId = newId('O')
    const byShop = new Map()
    for (const item of items) {
      const product = products.get(item.productId)
      const days = dateRange(item.startDate, item.endDate).length
      const shop = shops.get(product.shopId) || Object.values(read('wg_mock_shops', {})).find((s) => s.shopId === product.shopId)
      const line = {
        productId: product.productId, productName: product.name, size: item.size, quantity: item.quantity,
        stockKey: `SHOP#${product.shopId}#PRODUCT#${product.productId}#SIZE#${item.size}`,
        startDate: item.startDate, endDate: item.endDate, days,
        rentalPricePerDay: product.rentalPricePerDay, securityDeposit: product.securityDeposit,
        rentalAmount: product.rentalPricePerDay * days * item.quantity, deposit: product.securityDeposit * item.quantity,
      }
      if (!byShop.has(product.shopId)) byShop.set(product.shopId, { shopId: product.shopId, shopName: shop.shopName, items: [] })
      byShop.get(product.shopId).items.push(line)
    }
    const bookings = [...byShop.values()].map((g) => {
      const shopBookingId = newId('B')
      const bookingKey = `${nowISO}#${shopBookingId}`
      return {
        shopId: g.shopId, bookingKey, shopBookingId, orderId, customerId: user.sub, bookingStatus: 'PENDING',
        pickupDate: g.items.reduce((v, i) => (i.startDate < v ? i.startDate : v), g.items[0].startDate),
        returnDate: g.items.reduce((v, i) => (i.endDate > v ? i.endDate : v), g.items[0].endDate),
        items: g.items, rentalAmount: g.items.reduce((s, i) => s + i.rentalAmount, 0), securityDeposit: g.items.reduce((s, i) => s + i.deposit, 0),
        shopName: g.shopName, createdAt: nowISO, createdAtShopBookingId: bookingKey,
      }
    })
    const subtotal = bookings.reduce((s, b) => s + b.rentalAmount, 0)
    const totalDeposit = bookings.reduce((s, b) => s + b.securityDeposit, 0)
    const order = {
      orderId, customerId: user.sub, orderStatus: 'PENDING', paymentStatus: 'PENDING', subtotal, discount: 0, totalDeposit,
      totalAmount: subtotal + totalDeposit, shopBookingIds: bookings.map((b) => b.shopBookingId), createdAt: nowISO,
      reservationExpiresAt: new Date(Date.now() + HOLD_MS).toISOString(),
    }
    moveStock(bookings.flatMap((b) => b.items), 1)
    write(ORDERS_KEY, { ...read(ORDERS_KEY, {}), [orderId]: order })
    write(BOOKINGS_KEY, [...read(BOOKINGS_KEY, []), ...bookings])
    return { order, bookings }
  },

  async getOrder(orderId) {
    await delay(120)
    const user = await me()
    expireHolds()
    const order = read(ORDERS_KEY, {})[orderId]
    if (!order || order.customerId !== user.sub) throw fail('Order not found', 404)
    return { order, bookings: read(BOOKINGS_KEY, []).filter((b) => b.orderId === orderId) }
  },

  async cancelOrder(orderId) {
    await delay()
    const user = await me()
    expireHolds()
    const orders = read(ORDERS_KEY, {})
    const order = orders[orderId]
    if (!order || order.customerId !== user.sub) throw fail('Order not found', 404)
    if (order.orderStatus !== 'PENDING' || order.paymentStatus !== 'PENDING') throw fail('This order can no longer be cancelled', 409)
    const bookings = read(BOOKINGS_KEY, [])
    moveStock(bookings.filter((b) => b.orderId === orderId).flatMap((b) => b.items), -1)
    orders[orderId] = { ...order, orderStatus: 'CANCELLED' }
    write(ORDERS_KEY, orders)
    write(BOOKINGS_KEY, bookings.map((b) => (b.orderId === orderId ? { ...b, bookingStatus: 'CANCELLED' } : b)))
    return this.getOrder(orderId)
  },

  async myBookings() {
    await delay(120)
    const user = await me()
    expireHolds()
    const orders = read(ORDERS_KEY, {})
    const bookings = read(BOOKINGS_KEY, []).filter((b) => b.customerId === user.sub)
      .sort((a, b) => b.createdAtShopBookingId.localeCompare(a.createdAtShopBookingId))
      .map((b) => ({ ...b, paymentStatus: orders[b.orderId]?.paymentStatus || 'PENDING' }))
    return { bookings }
  },

  async checkAvailability(rawItems) {
    await delay()
    if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > MAX_LINES) throw new Error(`Items must contain 1 to ${MAX_LINES} lines`)
    const items = bookingItems(rawItems)
    const products = [...seed.products, ...read(PRODUCTS_KEY, [])]
    const productById = new Map(products.map((p) => [p.productId, p]))
    const totals = new Map()
    const lines = items.map((item, index) => {
      if (typeof item.productId !== 'string' || !item.productId.trim()) throw new Error(`Item ${index + 1}: productId is required`)
      if (typeof item.size !== 'string' || !item.size.trim()) throw new Error(`Item ${index + 1}: size must be a string`)
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) throw new Error(`Item ${index + 1}: quantity must be a whole number from 1 to ${MAX_QUANTITY}`)
      const problem = validateBookingRange(item.startDate, item.endDate)
      if (problem) throw new Error(`Item ${index + 1}: ${problem}`)
      const dates = dateRange(item.startDate, item.endDate)
      if (dates.length > MAX_RENTAL_DAYS) throw new Error(`Item ${index + 1}: choose at most ${MAX_RENTAL_DAYS} days`)
      const product = productById.get(item.productId)
      const shop = product && (shops.get(product.shopId) || Object.values(read('wg_mock_shops', {})).find((s) => s.shopId === product.shopId))
      const reason = !product || product.status !== 'ACTIVE' || !shop || shop.approvalStatus !== 'APPROVED' ? 'Product not available' : !(product.sizes || []).includes(item.size) ? 'Size not offered' : null
      const stockKey = product ? `SHOP#${product.shopId}#PRODUCT#${product.productId}#SIZE#${item.size}` : null
      if (stockKey && !reason) for (const date of dates) {
        const key = `${stockKey}|${date}`
        totals.set(key, (totals.get(key) || 0) + item.quantity)
      }
      return { ...item, dates, product, shop, stockKey, reason }
    })
    const results = lines.map((line) => {
      const base = { productId: line.productId, size: line.size, quantity: line.quantity, startDate: line.startDate, endDate: line.endDate }
      if (line.reason) return { ...base, available: false, maxAvailable: 0, reason: line.reason }
      const records = read(STOCK_KEY, {})[line.stockKey] || {}
      const seededFallback = seededIds.has(line.productId) && Object.keys(records).length === 0
      let maxAvailable = Infinity
      let reason
      for (const date of line.dates) {
        const record = records[date]
        const available = record ? Number(record.availableQuantity ?? 0) : seededFallback ? 5 : 0
        const otherWanted = (totals.get(`${line.stockKey}|${date}`) || 0) - line.quantity
        maxAvailable = Math.min(maxAvailable, Math.max(0, available - otherWanted))
        if (!record && !seededFallback) reason ||= `No stock set for ${date}`
        else if (available - otherWanted < line.quantity) reason ||= `Only ${Math.max(0, available - otherWanted)} left on ${date}`
      }
      if (maxAvailable === Infinity) maxAvailable = 0
      return { ...base, available: !reason && maxAvailable >= line.quantity, maxAvailable, ...(reason ? { reason } : {}) }
    })
    return { available: results.every((r) => r.available), items: results }
  },
}
