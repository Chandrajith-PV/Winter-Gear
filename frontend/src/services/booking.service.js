import { api } from '@/services/http'
import { useMockApi } from '@/config'
import { mockBooking } from '@/services/mock/mockBooking'

export const bookingService = {
  checkAvailability: (items) => useMockApi ? mockBooking.checkAvailability(items) : api('/availability/check', { method: 'POST', body: { items } }),
  createOrder: (items) => useMockApi ? mockBooking.createOrder(items) : api('/orders', { method: 'POST', body: { items }, auth: true }),
  getOrder: (orderId) => useMockApi ? mockBooking.getOrder(orderId) : api(`/orders/${encodeURIComponent(orderId)}`, { auth: true }),
  cancelOrder: (orderId) => useMockApi ? mockBooking.cancelOrder(orderId) : api(`/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST', auth: true }),
  myBookings: () => useMockApi ? mockBooking.myBookings() : api('/bookings/mine', { auth: true }),
}
