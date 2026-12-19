const orderModel = require('../models/order.model')
const shopBookingModel = require('../models/shopBooking.model')

/** The customer's shop bookings, newest first, each with its order's payment status. */
async function myBookings(user) {
  const [bookings, orders] = await Promise.all([shopBookingModel.findByCustomer(user.userId), orderModel.findByCustomer(user.userId)])
  const paymentByOrder = new Map(orders.map((o) => [o.orderId, o.paymentStatus]))
  return bookings.map((b) => ({ ...b, paymentStatus: paymentByOrder.get(b.orderId) || 'PENDING' }))
}

module.exports = { myBookings }
