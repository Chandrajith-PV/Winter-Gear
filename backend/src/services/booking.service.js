const orderModel = require('../models/order.model')
const shopBookingModel = require('../models/shopBooking.model')
const reviewModel = require('../models/review.model')

/** The customer's shop bookings, newest first, each with its order's payment status. */
async function myBookings(user) {
  const [bookings, orders] = await Promise.all([shopBookingModel.findByCustomer(user.userId), orderModel.findByCustomer(user.userId)])
  const paymentByOrder = new Map(orders.map((o) => [o.orderId, o.paymentStatus]))
  const returned = bookings.filter((b) => b.bookingStatus === 'RETURNED')
  const reviews = returned.length ? await Promise.all([...new Set(returned.map((b) => b.shopId))].map((id) => reviewModel.findByShop(id))) : []
  const reviewed = new Set(reviews.flat().map((r) => r.shopBookingId))
  return bookings.map((b) => ({ ...b, reviewSubmitted: reviewed.has(b.shopBookingId), paymentStatus: paymentByOrder.get(b.orderId) || 'PENDING' }))
}

module.exports = { myBookings }
