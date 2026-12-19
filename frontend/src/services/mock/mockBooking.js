import seed from '../../../../shared/seed-data.json'
import { dateRange } from '@/models/stock'
import { bookingItems, MAX_LINES, MAX_QUANTITY, MAX_RENTAL_DAYS, validateBookingRange } from '@/models/booking'

const STOCK_KEY = 'wg_mock_inventory'
const PRODUCTS_KEY = 'wg_mock_products'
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

export const mockBooking = {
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
