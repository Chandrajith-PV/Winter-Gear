// Pure business rules for rentals. No React, no network: easy to unit test.
import { toISODate } from '@/models/stock'

const MS_DAY = 86400000

/** Inclusive rental days: 12 Jan -> 14 Jan = 3 days. Returns 0 for an invalid range. */
export function rentalDays(start, end) {
  if (!start || !end) return 0
  const d = Math.round((new Date(end) - new Date(start)) / MS_DAY) + 1
  return d > 0 ? d : 0
}

export const todayISO = () => toISODate(new Date())

/** Price maths in one place so cart, checkout and invoices always agree. */
export function priceItem(item) {
  const days = rentalDays(item.startDate, item.endDate)
  const rent = item.rentalPricePerDay * days * item.quantity
  const deposit = item.securityDeposit * item.quantity
  return { days, rent, deposit, total: rent + deposit }
}

/** One cart -> one parent order -> one booking per shop (proposal section 3). */
export function groupByShop(pricedItems) {
  return Object.values(
    pricedItems.reduce((acc, i) => {
      acc[i.shopId] ??= { shopId: i.shopId, shopName: i.shopName, items: [], rent: 0, deposit: 0 }
      acc[i.shopId].items.push(i)
      acc[i.shopId].rent += i.rent
      acc[i.shopId].deposit += i.deposit
      return acc
    }, {})
  )
}

export function summarise(items) {
  const priced = items.map((i) => ({ ...i, ...priceItem(i) }))
  const subtotal = priced.reduce((s, i) => s + i.rent, 0)
  const totalDeposit = priced.reduce((s, i) => s + i.deposit, 0)
  return {
    items: priced,
    byShop: groupByShop(priced),
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal,
    totalDeposit,
    totalAmount: subtotal + totalDeposit,
    hasInvalidDates: priced.some((i) => i.days === 0),
  }
}
