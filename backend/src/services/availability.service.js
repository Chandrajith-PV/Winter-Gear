const productModel = require('../models/product.model')
const shopModel = require('../models/shop.model')
const inventoryModel = require('../models/inventory.model')
const { badRequest } = require('../utils/errors')
const { dateRange, stockKeyFor } = require('./inventory.service')

const MAX_LINES = 20
const MAX_QUANTITY = 10
const DAY_MS = 86400000

function todayInKolkata(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function cleanLines(items, now = new Date()) {
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_LINES) throw badRequest(`Items must contain 1 to ${MAX_LINES} lines`)
  const today = todayInKolkata(now)
  const todayMs = Date.parse(`${today}T00:00:00Z`)
  return items.map((item, index) => {
    if (!item || typeof item.productId !== 'string' || !item.productId.trim()) throw badRequest(`Item ${index + 1}: productId is required`)
    if (typeof item.size !== 'string' || !item.size.trim()) throw badRequest(`Item ${index + 1}: size must be a string`)
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) throw badRequest(`Item ${index + 1}: quantity must be a whole number from 1 to ${MAX_QUANTITY}`)
    let dates
    try { dates = dateRange(item.startDate, item.endDate) } catch (error) { throw badRequest(`Item ${index + 1}: ${error.message}`) }
    if (dates.length > 30) throw badRequest(`Item ${index + 1}: choose at most 30 days`)
    if (item.startDate < today) throw badRequest(`Item ${index + 1}: start date cannot be in the past`)
    const startMs = Date.parse(`${item.startDate}T00:00:00Z`)
    if (startMs > todayMs + 365 * DAY_MS) throw badRequest(`Item ${index + 1}: start date must be within 365 days`)
    return { productId: item.productId.trim(), size: item.size.trim(), quantity: item.quantity, startDate: item.startDate, endDate: item.endDate, dates }
  })
}

async function loadLines(lines) {
  return Promise.all(lines.map(async (line) => {
    const product = await productModel.findById(line.productId)
    if (!product) return { ...line, product: null, shop: null, reason: 'Product not available' }
    const shop = await shopModel.findById(product.shopId)
    const reason = product.status !== 'ACTIVE' || !shop || shop.approvalStatus !== 'APPROVED'
      ? 'Product not available'
      : !(product.sizes || []).includes(line.size) ? 'Size not offered' : null
    return { ...line, product, shop, stockKey: stockKeyFor(product.shopId, product.productId, line.size), reason }
  }))
}

function aggregateByStockDate(lines) {
  const totals = new Map()
  for (const line of lines) {
    if (!line.stockKey) continue
    for (const date of line.dates || dateRange(line.startDate, line.endDate)) {
      const key = `${line.stockKey}|${date}`
      totals.set(key, (totals.get(key) || 0) + line.quantity)
    }
  }
  return totals
}

async function checkAvailability(items) {
  const lines = await loadLines(cleanLines(items))
  const totals = aggregateByStockDate(lines)
  const records = new Map()
  await Promise.all([...new Set(lines.filter((l) => l.stockKey && !l.reason).map((l) => l.stockKey))].map(async (key) => {
    const relevant = lines.filter((l) => l.stockKey === key)
    const from = relevant.reduce((v, l) => l.startDate < v ? l.startDate : v, relevant[0].startDate)
    const to = relevant.reduce((v, l) => l.endDate > v ? l.endDate : v, relevant[0].endDate)
    const found = await inventoryModel.findRange(key, from, to)
    for (const record of found) records.set(`${key}|${record.rentalDate}`, record)
  }))

  const results = lines.map((line) => {
    const base = { productId: line.productId, size: line.size, quantity: line.quantity, startDate: line.startDate, endDate: line.endDate }
    if (line.reason) return { ...base, available: false, maxAvailable: 0, reason: line.reason }
    let maxAvailable = Infinity
    let reason
    for (const date of line.dates) {
      const key = `${line.stockKey}|${date}`
      const record = records.get(key)
      if (!record) { maxAvailable = 0; reason ||= `No stock set for ${date}`; continue }
      const availableQuantity = Number(record.availableQuantity ?? 0)
      const otherWanted = (totals.get(key) || 0) - line.quantity
      const capacityForLine = Math.max(0, availableQuantity - otherWanted)
      maxAvailable = Math.min(maxAvailable, capacityForLine)
      if (capacityForLine < line.quantity) reason ||= `Only ${capacityForLine} left on ${date}`
    }
    if (maxAvailable === Infinity) maxAvailable = 0
    return { ...base, available: !reason && maxAvailable >= line.quantity, maxAvailable, ...(reason ? { reason } : {}) }
  })
  return { available: results.every((r) => r.available), items: results }
}

module.exports = { cleanLines, loadLines, checkAvailability, aggregateByStockDate, todayInKolkata }
