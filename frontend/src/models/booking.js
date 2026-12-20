import { dateRange, toISODate } from '@/models/stock'

export const MAX_RENTAL_DAYS = 30
export const MAX_LINES = 20
export const MAX_QUANTITY = 10

export function bookingItems(source) {
  const items = Array.isArray(source) ? source : [source]
  return items.map((item) => ({
    productId: item.productId,
    size: item.size,
    quantity: item.quantity,
    startDate: item.startDate ?? item.from,
    endDate: item.endDate ?? item.to,
  }))
}

export function validateBookingRange(startDate, endDate, now = new Date()) {
  if (!startDate) return 'Choose a pickup date.'
  if (!endDate) return 'Choose a return date.'
  const base = toISODate(now)
  if (startDate < base) return 'Pickup date cannot be in the past.'
  let dates
  try { dates = dateRange(startDate, endDate) } catch (error) { return error.message }
  if (dates.length > MAX_RENTAL_DAYS) return `Choose at most ${MAX_RENTAL_DAYS} days.`
  const max = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 365)
  if (startDate > toISODate(max)) return 'Pickup date must be within 365 days.'
  return null
}

export const isCompleteBookingLine = (item) => Boolean(item?.productId && typeof item.size === 'string' && item.size.trim() && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= MAX_QUANTITY && !validateBookingRange(item.startDate, item.endDate))

export const BOOKING_STATUS_LABEL = {
  PENDING: 'Waiting for payment', CONFIRMED: 'Confirmed', READY: 'Ready for pickup',
  COLLECTED: 'Collected', RETURNED: 'Returned', CANCELLED: 'Cancelled', CANCELLATION_REQUESTED: 'Cancellation requested',
}
export const PAYMENT_STATUS_LABEL = { PENDING: 'Not paid', PAID: 'Paid', FAILED: 'Payment failed', REFUNDED: 'Refunded' }
export const bookingStatusLabel = (status) => BOOKING_STATUS_LABEL[status] || status
export const paymentStatusLabel = (status) => PAYMENT_STATUS_LABEL[status] || status

/** An unpaid order can be cancelled directly; paid orders use the separate cancellation-request path. */
export const canCancelOrder = (order) => order?.orderStatus === 'PENDING' && order?.paymentStatus === 'PENDING'

/** Whole seconds left on the 15 minute hold (0 once it has run out). */
export const secondsLeft = (order, now = Date.now()) => Math.max(0, Math.floor((Date.parse(order?.reservationExpiresAt) - now) / 1000) || 0)

export const formatCountdown = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
