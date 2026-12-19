// Pure rules for date-based stock. They mirror the backend (inventory.service.js) so mock mode behaves the same.
export const MAX_STOCK_DAYS = 366
export const MAX_QUANTITY = 10000
const DAY_MS = 86400000

/** Local calendar date as "YYYY-MM-DD" (what <input type="date"> uses). */
export const toISODate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number)
  return toISODate(new Date(y, m - 1, d + n))
}

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
  const ms = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? ms : NaN
}

/** Message for a bad range, or null if the range is fine. */
export function rangeProblem(from, to) {
  const a = parseDate(from)
  const b = parseDate(to)
  if (Number.isNaN(a)) return 'Choose a start date.'
  if (Number.isNaN(b)) return 'Choose an end date.'
  if (b < a) return 'The end date must be on or after the start date.'
  if ((b - a) / DAY_MS + 1 > MAX_STOCK_DAYS) return `Choose at most ${MAX_STOCK_DAYS} days at a time.`
  return null
}

/** Every date from `from` to `to` inclusive. Throws if the range is invalid. */
export function dateRange(from, to) {
  const problem = rangeProblem(from, to)
  if (problem) throw new Error(problem)
  const start = parseDate(from)
  const days = (parseDate(to) - start) / DAY_MS + 1
  return Array.from({ length: days }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10))
}

export const quantityProblem = (q, min) =>
  Number.isInteger(q) && q >= min && q <= MAX_QUANTITY ? null : `Quantity must be a whole number from ${min} to ${MAX_QUANTITY}.`

/** "5" -> 5, "" or "abc" -> NaN */
export const parseQuantity = (text) => (String(text ?? '').trim() === '' ? NaN : Number(text))

const held = (r) => (r?.reservedQuantity ?? 0) + (r?.rentedQuantity ?? 0)

export const stockKeyFor = (shopId, productId, size) => `SHOP#${shopId}#PRODUCT#${productId}#SIZE#${size}`

/** New records for "set stock". `existing` = Map(date -> record). Throws if the total is below reserved + rented. */
export function buildStock(stockKey, dates, existing, total, now = new Date().toISOString()) {
  const low = dates.find((d) => total < held(existing.get(d)))
  if (low) {
    const r = existing.get(low)
    throw new Error(`On ${low} ${r.reservedQuantity ?? 0} are reserved and ${r.rentedQuantity ?? 0} are rented, so the total cannot be less than ${held(r)}. Nothing was changed.`)
  }
  return dates.map((rentalDate) => {
    const old = existing.get(rentalDate)
    const reservedQuantity = old?.reservedQuantity ?? 0
    const rentedQuantity = old?.rentedQuantity ?? 0
    return { ...old, stockKey, rentalDate, totalQuantity: total, reservedQuantity, rentedQuantity, availableQuantity: total - reservedQuantity - rentedQuantity, updatedAt: now }
  })
}

/** New records for "mark damaged". Every date needs a record and must keep total >= reserved + rented. */
export function removeStock(dates, existing, n, now = new Date().toISOString()) {
  const missing = dates.filter((d) => !existing.has(d))
  if (missing.length) throw new Error(`Stock has not been set for ${missing.length} date(s) in this range, starting ${missing[0]}. Set the stock first.`)
  const low = dates.find((d) => existing.get(d).totalQuantity - n < held(existing.get(d)))
  if (low) {
    const r = existing.get(low)
    throw new Error(`On ${low} only ${r.totalQuantity - held(r)} are free (the rest are reserved or rented), so ${n} cannot be marked damaged. Nothing was changed.`)
  }
  return dates.map((d) => {
    const old = existing.get(d)
    const totalQuantity = old.totalQuantity - n
    return { ...old, totalQuantity, availableQuantity: totalQuantity - held(old), updatedAt: now }
  })
}
