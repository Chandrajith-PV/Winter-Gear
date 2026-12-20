import seed from '../../../../shared/seed-data.json'
import { auth } from '@/services/auth.service'
import { returnMockStock } from '@/services/mock/mockBooking'

const ORDERS = 'wg_mock_orders'
const BOOKINGS = 'wg_mock_bookings'
const PAYMENTS = 'wg_mock_payments'
const OWNER_SHOPS = 'wg_mock_shops' // { [ownerSub]: shop } written by the shop owner screens
const OVERRIDES = 'wg_mock_shop_status' // admin decisions for the seeded demo shops
const STATUSES = ['APPROVED', 'REJECTED', 'SUSPENDED']

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))
const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms))
const fail = (message, status) => Object.assign(new Error(message), { status })
const newest = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt))
const guard = async () => { const u = await auth.current(); if (u?.role !== 'ADMIN') throw fail('You do not have access to this resource', 403) }
const allShops = () => {
  const overrides = read(OVERRIDES, {})
  return [...seed.shops.map((s) => ({ ...s, approvalStatus: overrides[s.shopId] || s.approvalStatus })), ...Object.values(read(OWNER_SHOPS, {}))]
}
const countBy = (list, key) => list.reduce((acc, x) => ({ ...acc, [x[key]]: (acc[x[key]] || 0) + 1 }), {})

export const mockAdmin = {
  async stats() {
    await delay(); await guard()
    const payments = Object.values(read(PAYMENTS, {}))
    return {
      shops: countBy(allShops(), 'approvalStatus'),
      orders: countBy(Object.values(read(ORDERS, {})), 'orderStatus'),
      payments: countBy(payments, 'status'),
      revenue: payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + p.amount, 0),
      refunded: payments.filter((p) => p.status === 'REFUNDED').reduce((s, p) => s + p.amount, 0),
    }
  },
  async shops(status) {
    await delay(); await guard()
    return { items: allShops().filter((s) => !status || s.approvalStatus === status).sort(newest) }
  },
  async setShopStatus(shopId, status) {
    await delay(); await guard()
    if (!STATUSES.includes(status)) throw fail(`Status must be one of ${STATUSES.join(', ')}`, 400)
    const owner = Object.entries(read(OWNER_SHOPS, {})).find(([, s]) => s.shopId === shopId)
    if (owner) write(OWNER_SHOPS, { ...read(OWNER_SHOPS, {}), [owner[0]]: { ...owner[1], approvalStatus: status } })
    else if (seed.shops.some((s) => s.shopId === shopId)) write(OVERRIDES, { ...read(OVERRIDES, {}), [shopId]: status })
    else throw fail('Shop not found', 404)
    return allShops().find((s) => s.shopId === shopId)
  },
  async payments() {
    await delay(); await guard()
    return { items: Object.values(read(PAYMENTS, {})).sort(newest) }
  },
  async bookings() {
    await delay(); await guard()
    const orders = read(ORDERS, {})
    return { items: read(BOOKINGS, []).map(({ qrToken, ...b }) => ({ ...b, paymentStatus: orders[b.orderId]?.paymentStatus || 'PENDING' })).sort(newest) }
  },
  async refund(paymentId) {
    await delay(); await guard()
    const payments = read(PAYMENTS, {})
    const payment = payments[paymentId]
    if (!payment) throw fail('Payment not found', 404)
    if (!['PAID', 'REFUND_REQUIRED'].includes(payment.status)) throw fail('Only paid payments can be refunded', 409)
    const orders = read(ORDERS, {})
    const bookings = read(BOOKINGS, [])
    const mine = bookings.filter((b) => b.orderId === payment.orderId)
    if (payment.status === 'PAID') {
      if (orders[payment.orderId].orderStatus !== 'CONFIRMED' || mine.some((b) => b.bookingStatus !== 'CONFIRMED')) throw fail('Rental already started, refund it manually from the gateway dashboard', 409)
      returnMockStock(mine.flatMap((b) => b.items))
      orders[payment.orderId] = { ...orders[payment.orderId], orderStatus: 'CANCELLED', paymentStatus: 'REFUNDED' }
      write(ORDERS, orders)
      write(BOOKINGS, bookings.map((b) => (b.orderId === payment.orderId ? { ...b, bookingStatus: 'CANCELLED' } : b)))
    }
    payments[paymentId] = { ...payment, status: 'REFUNDED', refundedAt: new Date().toISOString() }
    write(PAYMENTS, payments)
    return payments[paymentId]
  },

  async customers() {
    await delay(); await guard()
    const statuses = read('wg_mock_customer_status', {})
    return { items: read('wg_mock_users', []).map((u) => ({
      userId: u.sub, name: u.name || '', email: u.email, role: u.role || 'CUSTOMER',
      status: statuses[u.sub] || 'ACTIVE', createdAt: u.createdAt || '',
    })).sort(newest) }
  },
  async setCustomerStatus(userId, status) {
    await delay(); await guard()
    if (!['ACTIVE', 'BLOCKED'].includes(status)) throw fail('Status must be ACTIVE or BLOCKED', 400)
    if (!read('wg_mock_users', []).some((u) => u.sub === userId)) throw fail('Customer not found', 404)
    const statuses = read('wg_mock_customer_status', {})
    write('wg_mock_customer_status', { ...statuses, [userId]: status })
    return { userId, status }
  },
  async products() {
    await delay(); await guard()
    const overrides = read('wg_mock_product_status', {})
    const ownerProducts = read('wg_mock_products', [])
    const items = [...seed.products, ...ownerProducts].map((p) => ({ ...p, status: overrides[p.productId] || p.status }))
    return { items: items.sort((a, b) => a.name.localeCompare(b.name)) }
  },
  async moderateProduct(productId, status) {
    await delay(); await guard()
    if (!['ACTIVE', 'INACTIVE'].includes(status)) throw fail('Status must be ACTIVE or INACTIVE', 400)
    const products = [...seed.products, ...read('wg_mock_products', [])]
    const product = products.find((p) => p.productId === productId)
    if (!product) throw fail('Product not found', 404)
    const overrides = read('wg_mock_product_status', {})
    write('wg_mock_product_status', { ...overrides, [productId]: status })
    return { ...product, status }
  },
}
