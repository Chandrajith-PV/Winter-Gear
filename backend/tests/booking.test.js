const test = require('node:test')
const assert = require('node:assert/strict')
const orderModel = require('../src/models/order.model')
const shopBookingModel = require('../src/models/shopBooking.model')
const reservationModel = require('../src/models/reservation.model')
const bookings = require('../src/services/booking.service')

test('my bookings adds each order payment status, keeps newest-first order', async () => {
  shopBookingModel.findByCustomer = async () => [{ shopBookingId: 'B2', orderId: 'O2', shopName: 'A' }, { shopBookingId: 'B1', orderId: 'O1', shopName: 'B' }]
  orderModel.findByCustomer = async () => [{ orderId: 'O1', paymentStatus: 'PAID' }, { orderId: 'O2', paymentStatus: 'PENDING' }]
  const list = await bookings.myBookings({ userId: 'U1' })
  assert.deepEqual(list.map((b) => [b.shopBookingId, b.paymentStatus, b.shopName]), [['B2', 'PENDING', 'A'], ['B1', 'PAID', 'B']])
})

test('failedReservation maps the first failed stock row, ignores the order and booking puts', () => {
  const err = (reasons) => ({ name: 'TransactionCanceledException', CancellationReasons: reasons })
  const ok = { Code: 'None' }, bad = { Code: 'ConditionalCheckFailed' }
  assert.deepEqual(reservationModel.failedReservation(err([ok, bad, bad, ok]), 3), { reservationIndex: 1 })
  assert.equal(reservationModel.failedReservation(err([ok, ok, bad]), 2), null) // the order Put failed, not stock
  assert.equal(reservationModel.failedReservation(new Error('boom'), 3), null)
})

test('reserve sends ONE transaction: conditional stock updates plus order and booking puts', async () => {
  const { doc } = require('../src/utils/db')
  let sent
  doc.send = async (cmd) => { sent = cmd.input }
  await reservationModel.reserve({
    reservations: [{ stockKey: 'K', rentalDate: '2027-01-01', quantity: 2 }],
    order: { orderId: 'O1' }, bookings: [{ shopId: 'S1', bookingKey: 'k' }], now: 'n',
  })
  assert.equal(sent.ClientRequestToken, 'O1')
  assert.equal(sent.TransactItems.length, 3)
  const u = sent.TransactItems[0].Update
  assert.match(u.UpdateExpression, /reservedQuantity \+ :q/)
  assert.match(u.UpdateExpression, /availableQuantity - :q/)
  assert.match(u.ConditionExpression, /attribute_exists\(stockKey\) AND availableQuantity >= :q/)
  assert.ok(sent.TransactItems[1].Put && sent.TransactItems[2].Put)
})

test('release reverses the stock with a reservedQuantity guard and cancels order and bookings', async () => {
  const { doc } = require('../src/utils/db')
  let sent
  doc.send = async (cmd) => { sent = cmd.input }
  await reservationModel.release({
    reservations: [{ stockKey: 'K', rentalDate: '2027-01-01', quantity: 2 }],
    order: { orderId: 'O1' }, bookings: [{ shopId: 'S1', bookingKey: 'k' }], now: 'n', requirePaymentPending: true,
  })
  const [stock, order, booking] = sent.TransactItems.map((t) => t.Update)
  assert.match(stock.UpdateExpression, /reservedQuantity - :q/)
  assert.equal(stock.ConditionExpression, 'reservedQuantity >= :q')
  assert.match(order.ConditionExpression, /orderStatus = :p AND paymentStatus = :p/)
  assert.equal(booking.ExpressionAttributeValues[':c'], 'CANCELLED')
})

test('a transaction over 100 actions is refused before calling DynamoDB', async () => {
  const many = Array.from({ length: 100 }, (_, i) => ({ stockKey: 'K', rentalDate: `d${i}`, quantity: 1 }))
  await assert.rejects(reservationModel.reserve({ reservations: many, order: {}, bookings: [], now: 'n' }), /Too many/)
})
