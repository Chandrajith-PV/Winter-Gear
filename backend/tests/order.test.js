const test = require('node:test')
const assert = require('node:assert/strict')
const productModel = require('../src/models/product.model')
const shopModel = require('../src/models/shop.model')
const orderModel = require('../src/models/order.model')
const shopBookingModel = require('../src/models/shopBooking.model')
const reservationModel = require('../src/models/reservation.model')
const orders = require('../src/services/order.service')

const future = (days = 0) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return new Date(Date.UTC(Number(v.year), Number(v.month) - 1, Number(v.day) + days)).toISOString().slice(0, 10)
}
const user = { userId: 'U1', role: 'CUSTOMER' }
const line = (o = {}) => ({ productId: 'P1', size: '8', quantity: 2, startDate: future(1), endDate: future(3), ...o })

let calls, savedOrders, savedBookings, reserveError
test.beforeEach(() => {
  calls = { reserve: [], release: [] }
  savedOrders = new Map(); savedBookings = []; reserveError = null
  productModel.findById = async (id) => ({
    P1: { productId: 'P1', shopId: 'S1', name: 'Boots', sizes: ['8'], status: 'ACTIVE', rentalPricePerDay: 100, securityDeposit: 500 },
    P2: { productId: 'P2', shopId: 'S2', name: 'Gloves', sizes: ['M'], status: 'ACTIVE', rentalPricePerDay: 50, securityDeposit: 200 },
    P3: { productId: 'P3', shopId: 'S1', name: 'Hat', sizes: ['M'], status: 'INACTIVE', rentalPricePerDay: 10, securityDeposit: 10 },
  })[id]
  shopModel.findById = async (id) => ({ S1: { shopId: 'S1', shopName: 'Shop One', approvalStatus: 'APPROVED' }, S2: { shopId: 'S2', shopName: 'Shop Two', approvalStatus: 'APPROVED' } })[id]
  reservationModel.reserve = async (args) => {
    if (reserveError) throw reserveError
    calls.reserve.push(args); savedOrders.set(args.order.orderId, args.order); savedBookings.push(...args.bookings)
  }
  reservationModel.release = async (args) => { calls.release.push(args) }
  orderModel.findById = async (id) => savedOrders.get(id)
  orderModel.findExpiredPending = async () => [...savedOrders.values()]
  shopBookingModel.findByOrder = async (id) => savedBookings.filter((b) => b.orderId === id)
})

test('creates one order with one booking per shop and server-side prices', async () => {
  const { order, bookings } = await orders.createOrder(user, [line(), line({ productId: 'P2', size: 'M', quantity: 1 })])
  assert.match(order.orderId, /^O[0-9A-F]{10}$/)
  assert.equal(bookings.length, 2)
  assert.match(bookings[0].shopBookingId, /^B[0-9A-F]{10}$/)
  const boots = bookings.find((b) => b.shopId === 'S1')
  assert.equal(boots.rentalAmount, 100 * 3 * 2) // 3 inclusive days
  assert.equal(boots.securityDeposit, 1000)
  assert.equal(boots.pickupDate, future(1)); assert.equal(boots.returnDate, future(3))
  assert.equal(boots.createdAtShopBookingId, boots.bookingKey)
  assert.equal(boots.shopName, 'Shop One')
  assert.equal(order.subtotal, 600 + 150)
  assert.equal(order.totalDeposit, 1000 + 200)
  assert.equal(order.totalAmount, 750 + 1200)
  assert.equal(order.orderStatus, 'PENDING'); assert.equal(order.paymentStatus, 'PENDING'); assert.equal(order.discount, 0)
  assert.deepEqual(order.shopBookingIds, bookings.map((b) => b.shopBookingId))
  assert.equal(Date.parse(order.reservationExpiresAt) - Date.parse(order.createdAt), 15 * 60000)
})

test('ignores any prices the browser sends', async () => {
  const { order } = await orders.createOrder(user, [{ ...line(), rentalPricePerDay: 1, securityDeposit: 0 }])
  assert.equal(order.subtotal, 600)
})

test('aggregates duplicate lines per stock date and sorts reservations', async () => {
  await orders.createOrder(user, [line({ quantity: 3 }), line({ quantity: 2 })])
  const r = calls.reserve[0].reservations
  assert.equal(r.length, 3)
  assert.ok(r.every((x) => x.quantity === 5 && x.stockKey === 'SHOP#S1#PRODUCT#P1#SIZE#8'))
  assert.deepEqual(r.map((x) => x.rentalDate), [future(1), future(2), future(3)])
})

test('unavailable product, size or shop is a 409 naming the item', async () => {
  await assert.rejects(orders.createOrder(user, [line({ productId: 'P3', size: 'M' })]), (e) => e.statusCode === 409 && /Hat/.test(e.message))
  await assert.rejects(orders.createOrder(user, [line({ size: '99' })]), (e) => e.statusCode === 409 && /Size not offered/.test(e.message))
})

test('validation errors stay 400', async () => {
  await assert.rejects(orders.createOrder(user, []), (e) => e.statusCode === 400)
  await assert.rejects(orders.createOrder(user, [line({ startDate: '2000-01-01', endDate: '2000-01-02' })]), (e) => e.statusCode === 400)
})

test('a stock conflict becomes 409 with product, size and first failing date', async () => {
  reserveError = Object.assign(new Error('x'), { reservationIndex: 1 })
  await assert.rejects(orders.createOrder(user, [line()]), (e) => e.statusCode === 409 && e.message === `Boots (size 8) is no longer available on ${future(2)}`)
})

test('orders needing more than 100 writes are rejected with 400', async () => {
  const many = Array.from({ length: 4 }, (_, i) => line({ size: '8', startDate: future(1), endDate: future(30) }))
  // 30 dates of one stock line = 30 reservations; make enough distinct sizes via products by faking ids
  productModel.findById = async (id) => ({ productId: id, shopId: 'S1', name: id, sizes: ['8'], status: 'ACTIVE', rentalPricePerDay: 1, securityDeposit: 1 })
  const items = many.map((m, i) => ({ ...m, productId: `X${i}` }))
  await assert.rejects(orders.createOrder(user, items), (e) => e.statusCode === 400 && /split/.test(e.message))
})

test('only the owner can read an order; others get 404', async () => {
  const { order } = await orders.createOrder(user, [line()])
  const got = await orders.getOrder(user, order.orderId)
  assert.equal(got.bookings.length, 1)
  await assert.rejects(orders.getOrder({ userId: 'U2' }, order.orderId), (e) => e.statusCode === 404)
  await assert.rejects(orders.getOrder(user, 'ONOPE'), (e) => e.statusCode === 404)
})

test('cancel releases the reserved stock once', async () => {
  const { order } = await orders.createOrder(user, [line()])
  await orders.cancelOrder(user, order.orderId)
  assert.equal(calls.release.length, 1)
  assert.equal(calls.release[0].reservations.length, 3)
  assert.equal(calls.release[0].reservations[0].quantity, 2)
  assert.equal(calls.release[0].requirePaymentPending, true)
})

test('cancel is refused for other users, paid or already cancelled orders', async () => {
  const { order } = await orders.createOrder(user, [line()])
  await assert.rejects(orders.cancelOrder({ userId: 'U2' }, order.orderId), (e) => e.statusCode === 404)
  savedOrders.set(order.orderId, { ...order, paymentStatus: 'PAID' })
  await assert.rejects(orders.cancelOrder(user, order.orderId), (e) => e.statusCode === 409)
  savedOrders.set(order.orderId, { ...order, orderStatus: 'CANCELLED' })
  await assert.rejects(orders.cancelOrder(user, order.orderId), (e) => e.statusCode === 409)
  assert.equal(calls.release.length, 0)
})

test('a lost race on cancel (transaction condition fails) is a 409', async () => {
  const { order } = await orders.createOrder(user, [line()])
  reservationModel.release = async () => { throw Object.assign(new Error('x'), { name: 'TransactionCanceledException' }) }
  await assert.rejects(orders.cancelOrder(user, order.orderId), (e) => e.statusCode === 409)
})

test('expirePendingOrders releases expired unpaid orders and skips ones that changed', async () => {
  const a = (await orders.createOrder(user, [line()])).order
  const b = (await orders.createOrder(user, [line({ size: '8' })])).order
  savedOrders.set(b.orderId, { ...b, paymentStatus: 'PAID' })
  const released = await orders.expirePendingOrders(new Date(Date.now() + 3600000).toISOString())
  assert.equal(released, 1)
  assert.equal(calls.release.length, 1)
  assert.equal(calls.release[0].order.orderId, a.orderId)
})

test('exports what Member 4 needs', async () => {
  assert.equal(typeof orders.getOrderById, 'function')
  assert.equal(typeof orders.releaseOrder, 'function')
  assert.equal(typeof orders.expirePendingOrders, 'function')
})
