const test = require('node:test')
const assert = require('node:assert/strict')
const shopModel = require('../src/models/shop.model')
const orderModel = require('../src/models/order.model')
const shopBookingModel = require('../src/models/shopBooking.model')
const paymentModel = require('../src/models/payment.model')
const userModel = require('../src/models/user.model')
const productModel = require('../src/models/product.model')
const admin = require('../src/services/admin.service')
const controller = require('../src/controllers/admin.controller')

const event = (role, extra = {}) => ({ requestContext: { authorizer: { jwt: { claims: { sub: 'u', 'cognito:groups': role } } } }, ...extra })

test('shops can be approved, rejected or suspended; anything else is 400', async () => {
  const updates = []
  shopModel.findById = async (id) => (id === 'S1' ? { shopId: 'S1' } : undefined)
  shopModel.update = async (id, f) => { updates.push([id, f.approvalStatus]); return { shopId: id, ...f } }
  for (const s of ['APPROVED', 'REJECTED', 'SUSPENDED']) await admin.setShopStatus('S1', s)
  assert.deepEqual(updates.map((u) => u[1]), ['APPROVED', 'REJECTED', 'SUSPENDED'])
  await assert.rejects(admin.setShopStatus('S1', 'PENDING'), (e) => e.statusCode === 400)
  await assert.rejects(admin.setShopStatus('NOPE', 'APPROVED'), (e) => e.statusCode === 404)
})

test('listShops filters by status, newest first', async () => {
  shopModel.findAll = async () => [{ shopId: 'A', approvalStatus: 'PENDING', createdAt: '2026-01-01' }, { shopId: 'B', approvalStatus: 'PENDING', createdAt: '2026-02-01' }, { shopId: 'C', approvalStatus: 'APPROVED', createdAt: '2026-03-01' }]
  assert.deepEqual((await admin.listShops('PENDING')).map((s) => s.shopId), ['B', 'A'])
})

test('bookings list never exposes QR tokens and carries payment status', async () => {
  shopBookingModel.findAll = async () => [{ shopBookingId: 'B1', orderId: 'O1', qrToken: 'secret', createdAt: '2026-01-01' }]
  orderModel.findAll = async () => [{ orderId: 'O1', paymentStatus: 'PAID' }]
  const [b] = await admin.listBookings()
  assert.equal(b.qrToken, undefined); assert.equal(b.paymentStatus, 'PAID')
})

test('stats add up paid revenue and refunds', async () => {
  shopModel.findAll = async () => [{ approvalStatus: 'APPROVED' }, { approvalStatus: 'PENDING' }]
  orderModel.findAll = async () => [{ orderStatus: 'CONFIRMED' }]
  paymentModel.findAll = async () => [{ status: 'PAID', amount: 1000 }, { status: 'PAID', amount: 500 }, { status: 'REFUNDED', amount: 300 }]
  userModel.findAll = async () => [{ userId: 'U1' }, { userId: 'U2' }]
  productModel.findAll = async () => [{ productId: 'P1' }]
  shopBookingModel.findAll = async () => [{ shopBookingId: 'B1' }]
  const s = await admin.stats()
  assert.equal(s.revenue, 1500); assert.equal(s.refunded, 300); assert.equal(s.shops.PENDING, 1)
  assert.equal(s.customers, 2); assert.equal(s.products, 1); assert.equal(s.bookings, 1)
})

test('admin endpoints are ADMIN-only', async () => {
  for (const fn of [controller.stats, controller.shops, controller.payments, controller.bookings, controller.refund, controller.setShopStatus]) {
    assert.equal((await fn(event('SHOP_OWNER'))).statusCode, 403)
    assert.equal((await fn(event('CUSTOMER'))).statusCode, 403)
    assert.equal((await fn({})).statusCode, 403)
  }
})

