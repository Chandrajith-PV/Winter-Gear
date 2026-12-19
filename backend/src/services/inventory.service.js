const { myProduct } = require('./ownerProduct.service')
const inventoryModel = require('../models/inventory.model')
const { badRequest, conflict } = require('../utils/errors')

const MAX_DAYS = 366
const MAX_QUANTITY = 10000
const DAY_MS = 24 * 60 * 60 * 1000

/** Partition key of the Inventory table: one stock line per shop, product and size. */
const stockKeyFor = (shopId, productId, size) => `SHOP#${shopId}#PRODUCT#${productId}#SIZE#${size}`

/** Strict "YYYY-MM-DD" (a real calendar date) -> UTC midnight in ms. */
function parseDate(value, label) {
  const ok = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  const ms = ok ? Date.parse(`${value}T00:00:00Z`) : NaN
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== value) throw badRequest(`${label} must be a real date like 2026-12-31`)
  return ms
}

/** Every date from `from` to `to` inclusive, as "YYYY-MM-DD" strings. At most 366 days. */
function dateRange(from, to) {
  const start = parseDate(from, 'Start date')
  const end = parseDate(to, 'End date')
  if (end < start) throw badRequest('End date must be on or after the start date')
  const days = (end - start) / DAY_MS + 1
  if (days > MAX_DAYS) throw badRequest(`Choose at most ${MAX_DAYS} days at a time`)
  return Array.from({ length: days }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10))
}

function cleanQuantity(value, { min, label }) {
  if (!Number.isInteger(value) || value < min || value > MAX_QUANTITY) throw badRequest(`${label} must be a whole number from ${min} to ${MAX_QUANTITY}`)
  return value
}

/** Checks the product is the caller's and the size is one it offers. Returns what the stock functions need. */
async function resolveLine(user, { productId, size } = {}) {
  const { shop, product } = await myProduct(user, productId)
  if (typeof size !== 'string' || !(product.sizes || []).includes(size)) throw badRequest('Choose one of the sizes this product offers')
  return { shop, product, size, stockKey: stockKeyFor(shop.shopId, product.productId, size) }
}

const byDate = (records) => new Map(records.map((r) => [r.rentalDate, r]))
const held = (r) => (r?.reservedQuantity ?? 0) + (r?.rentedQuantity ?? 0)

/** Sets the total stock for every date in a range. Reserved and rented counts are kept, available is recomputed. */
exports.setStock = async (user, input = {}) => {
  const { stockKey, product, size } = await resolveLine(user, input)
  const total = cleanQuantity(input.quantity, { min: 0, label: 'Quantity' })
  const dates = dateRange(input.from, input.to)
  const existing = byDate(await inventoryModel.findRange(stockKey, dates[0], dates[dates.length - 1]))

  const tooLow = dates.find((d) => total < held(existing.get(d)))
  if (tooLow) {
    const r = existing.get(tooLow)
    throw conflict(`On ${tooLow} ${r.reservedQuantity ?? 0} are reserved and ${r.rentedQuantity ?? 0} are rented, so the total cannot be less than ${held(r)}. Nothing was changed.`)
  }

  const now = new Date().toISOString()
  const items = dates.map((rentalDate) => {
    const old = existing.get(rentalDate)
    const reservedQuantity = old?.reservedQuantity ?? 0
    const rentedQuantity = old?.rentedQuantity ?? 0
    return { ...old, stockKey, rentalDate, totalQuantity: total, reservedQuantity, rentedQuantity, availableQuantity: total - reservedQuantity - rentedQuantity, updatedAt: now }
  })
  await inventoryModel.putMany(items)
  return { stockKey, productId: product.productId, size, from: dates[0], to: dates[dates.length - 1], days: dates.length, totalQuantity: total }
}

/** Stock records of one product size between two dates. Dates with no record are simply absent. */
exports.getStock = async (user, query = {}) => {
  const { stockKey, product, size } = await resolveLine(user, query)
  const dates = dateRange(query.from, query.to)
  const items = await inventoryModel.findRange(stockKey, dates[0], dates[dates.length - 1])
  return { stockKey, productId: product.productId, size, from: dates[0], to: dates[dates.length - 1], items }
}

/** Takes N units out of stock (damaged or unavailable) for a date range, never below reserved + rented. */
exports.markDamaged = async (user, input = {}) => {
  const { stockKey, product, size } = await resolveLine(user, input)
  const n = cleanQuantity(input.quantity, { min: 1, label: 'Quantity' })
  const dates = dateRange(input.from, input.to)
  const existing = byDate(await inventoryModel.findRange(stockKey, dates[0], dates[dates.length - 1]))

  const missing = dates.filter((d) => !existing.has(d))
  if (missing.length) throw badRequest(`Stock has not been set for ${missing.length} date(s) in this range, starting ${missing[0]}. Set the stock first.`)
  const tooLow = dates.find((d) => existing.get(d).totalQuantity - n < held(existing.get(d)))
  if (tooLow) {
    const r = existing.get(tooLow)
    throw conflict(`On ${tooLow} only ${r.totalQuantity - held(r)} are free (the rest are reserved or rented), so ${n} cannot be marked damaged. Nothing was changed.`)
  }

  const now = new Date().toISOString()
  const items = dates.map((d) => {
    const old = existing.get(d)
    const totalQuantity = old.totalQuantity - n
    return { ...old, totalQuantity, availableQuantity: totalQuantity - held(old), updatedAt: now }
  })
  await inventoryModel.putMany(items)
  return { stockKey, productId: product.productId, size, from: dates[0], to: dates[dates.length - 1], days: dates.length, removed: n }
}

exports.stockKeyFor = stockKeyFor
exports.dateRange = dateRange
exports.MAX_DAYS = MAX_DAYS
