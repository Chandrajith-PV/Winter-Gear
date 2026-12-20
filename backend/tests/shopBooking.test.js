const test = require('node:test')
const assert = require('node:assert/strict')
const shopModel = require('../src/models/shop.model')
const bookingModel = require('../src/models/shopBooking.model')
const orderModel = require('../src/models/order.model')
const { doc } = require('../src/utils/db')
const service = require('../src/services/shopBooking.service')

const user = { userId: 'OWNER1', role: 'SHOP_OWNER' }
const booking = () => ({
  shopId: 'S1', bookingKey: '2026-12-20#B1', shopBookingId: 'B1', orderId: 'O1', customerId: 'C1',
  bookingStatus: 'CONFIRMED', shopDecisionStatus: 'ACCEPTED', qrToken: 'abc123',
  items: [{ productId: 'P1', productName: 'Boots', size: '8', quantity: 1, stockKey: 'K1', startDate: '2026-12-25', endDate: '2026-12-26' }],
  rentalAmount: 100, securityDeposit: 50, createdAt: '2026-12-20',
})

test('shop booking list is scoped to the owner and never returns QR tokens', async () => {
  shopModel.findByOwner = async () => ({ shopId: 'S1' })
  bookingModel.findAll = async () => [booking(), { ...booking(), shopId: 'S2', shopBookingId: 'B2' }]
  orderModel.findAll = async () => [{ orderId: 'O1', paymentStatus: 'PAID' }]
  const result = await service.listMine(user)
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].qrToken, undefined)
  assert.equal(result.items[0].paymentStatus, 'PAID')
})

test('shop decision only accepts ACCEPTED or REJECTED and updates own booking', async () => {
  shopModel.findByOwner = async () => ({ shopId: 'S1' })
  bookingModel.findById = async () => { const b = booking(); delete b.shopDecisionStatus; return b }
  bookingModel.update = async (_b, fields) => ({ ...booking(), ...fields })
  const result = await service.decide(user, 'B1', 'REJECTED')
  assert.equal(result.shopDecisionStatus, 'REJECTED')
  await assert.rejects(service.decide(user, 'B1', 'MAYBE'), (e) => e.statusCode === 400)
})

test('pickup QR transaction moves each rental date from reserved to rented and updates booking', async () => {
  shopModel.findByOwner = async () => ({ shopId: 'S1' })
  bookingModel.findById = async () => booking()
  const original = doc.send
  let command
  doc.send = async (cmd) => { command = cmd; return {} }
  try {
    const result = await service.processQr(user, { shopBookingId: 'B1', qrToken: 'abc123', action: 'PICKUP' })
    assert.equal(result.bookingStatus, 'COLLECTED')
    assert.equal(command.input.TransactItems.length, 3)
    assert.match(command.input.TransactItems[0].Update.UpdateExpression, /reservedQuantity = reservedQuantity - :q/)
  } finally { doc.send = original }
})

test('wrong QR token is rejected before inventory changes', async () => {
  shopModel.findByOwner = async () => ({ shopId: 'S1' })
  bookingModel.findById = async () => booking()
  await assert.rejects(service.processQr(user, { shopBookingId: 'B1', qrToken: 'wrong', action: 'PICKUP' }), (e) => e.statusCode === 403)
})
