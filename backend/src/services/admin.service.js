const shopModel = require('../models/shop.model')
const orderModel = require('../models/order.model')
const shopBookingModel = require('../models/shopBooking.model')
const paymentModel = require('../models/payment.model')
const userModel = require('../models/user.model')
const productModel = require('../models/product.model')
const cognitoModel = require('../models/cognito.model')
const { badRequest, notFound } = require('../utils/errors')

const SHOP_STATUSES = ['APPROVED', 'REJECTED', 'SUSPENDED']
const newestFirst = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt))

async function listShops(status) {
  const shops = await shopModel.findAll()
  return shops.filter((s) => !status || s.approvalStatus === status).sort(newestFirst)
}

/** Approve, reject or suspend. The public shop list only shows APPROVED shops, so this controls visibility. */
async function setShopStatus(shopId, status) {
  if (!SHOP_STATUSES.includes(status)) throw badRequest(`Status must be one of ${SHOP_STATUSES.join(', ')}`)
  const shop = await shopModel.findById(shopId)
  if (!shop) throw notFound('Shop not found')
  return shopModel.update(shopId, { approvalStatus: status, reviewedAt: new Date().toISOString() })
}

async function listPayments() {
  return (await paymentModel.findAll()).sort(newestFirst)
}

async function listBookings() {
  const [bookings, orders] = await Promise.all([shopBookingModel.findAll(), orderModel.findAll()])
  const orderById = new Map(orders.map((o) => [o.orderId, o]))
  return bookings
    .map(({ qrToken, ...b }) => { const order = orderById.get(b.orderId); return { ...b, paymentStatus: order?.paymentStatus || 'PENDING', orderStatus: order?.orderStatus || 'UNKNOWN', cancellationRequestedAt: order?.cancellationRequestedAt || null } }) // never expose QR tokens
    .sort(newestFirst)
    .slice(0, 200)
}

async function listCustomers() {
  return (await userModel.findAll()).sort(newestFirst).map(({ userId, name, email, phone, role, status, createdAt }) => ({ userId, name, email, phone, role, status: status || 'ACTIVE', createdAt }))
}

async function setCustomerStatus(userId, status) {
  if (!['ACTIVE', 'BLOCKED'].includes(status)) throw badRequest('Status must be ACTIVE or BLOCKED')
  const user = await userModel.findById(userId)
  if (!user) throw notFound('Customer not found')
  if (user.role === 'ADMIN') throw badRequest('Administrator accounts cannot be blocked here')
  const cognitoUsername = user.cognitoUsername || user.email
  if (!cognitoUsername) throw badRequest('This account has no Cognito username and cannot be updated')
  if (status === 'BLOCKED') await cognitoModel.disableUser(cognitoUsername)
  else await cognitoModel.enableUser(cognitoUsername)
  return userModel.update(userId, { status, statusUpdatedAt: new Date().toISOString() })
}

async function listProducts() {
  return (await productModel.findAll()).sort(newestFirst)
}

async function moderateProduct(productId, status) {
  if (!['ACTIVE', 'INACTIVE'].includes(status)) throw badRequest('Status must be ACTIVE or INACTIVE')
  const product = await productModel.findById(productId)
  if (!product) throw notFound('Product not found')
  return productModel.update(productId, { status, moderatedAt: new Date().toISOString() })
}

async function stats() {
  const [shops, orders, payments, customers, products, bookings] = await Promise.all([shopModel.findAll(), orderModel.findAll(), paymentModel.findAll(), userModel.findAll(), productModel.findAll(), shopBookingModel.findAll()])
  const countBy = (list, key) => list.reduce((acc, x) => ({ ...acc, [x[key]]: (acc[x[key]] || 0) + 1 }), {})
  const paid = payments.filter((p) => p.status === 'PAID')
  return {
    customers: customers.length,
    products: products.length,
    bookings: bookings.length,
    shops: countBy(shops, 'approvalStatus'),
    orders: countBy(orders, 'orderStatus'),
    payments: countBy(payments, 'status'),
    revenue: paid.reduce((s, p) => s + Number(p.amount || 0), 0),
    refunded: payments.filter((p) => p.status === 'REFUNDED').reduce((s, p) => s + Number(p.amount || 0), 0),
  }
}

module.exports = { listShops, setShopStatus, listPayments, listBookings, listCustomers, setCustomerStatus, listProducts, moderateProduct, stats, SHOP_STATUSES }
