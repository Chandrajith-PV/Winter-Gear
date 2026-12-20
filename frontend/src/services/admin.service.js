import { api } from '@/services/http'
import { useMockApi } from '@/config'
import { mockAdmin } from '@/services/mock/mockAdmin'

const real = (path, options = {}) => api(path, { auth: true, ...options })

export const adminService = {
  stats: () => useMockApi ? mockAdmin.stats() : real('/admin/stats'),
  shops: (status) => useMockApi ? mockAdmin.shops(status) : real('/admin/shops', { query: { status } }),
  setShopStatus: (shopId, status) => useMockApi ? mockAdmin.setShopStatus(shopId, status) : real(`/admin/shops/${encodeURIComponent(shopId)}/status`, { method: 'POST', body: { status } }),
  payments: () => useMockApi ? mockAdmin.payments() : real('/admin/payments'),
  refund: (paymentId) => useMockApi ? mockAdmin.refund(paymentId) : real(`/admin/payments/${encodeURIComponent(paymentId)}/refund`, { method: 'POST' }),
  bookings: () => useMockApi ? mockAdmin.bookings() : real('/admin/bookings'),
  customers: () => useMockApi ? mockAdmin.customers() : real('/admin/customers'),
  setCustomerStatus: (userId, status) => useMockApi ? mockAdmin.setCustomerStatus(userId, status) : real(`/admin/customers/${encodeURIComponent(userId)}/status`, { method: 'POST', body: { status } }),
  products: () => useMockApi ? mockAdmin.products() : real('/admin/products'),
  moderateProduct: (productId, status) => useMockApi ? mockAdmin.moderateProduct(productId, status) : real(`/admin/products/${encodeURIComponent(productId)}/status`, { method: 'POST', body: { status } }),
}
