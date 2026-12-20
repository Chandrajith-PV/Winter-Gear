import { api } from '@/services/http'
export const shopBookingService = {
  mine: () => api('/shop/bookings', { auth: true }),
  decide: (bookingId, decision) => api(`/shop/bookings/${encodeURIComponent(bookingId)}/decision`, { method: 'POST', body: { decision }, auth: true }),
  qr: (body) => api('/shop/bookings/qr', { method: 'POST', body, auth: true }),
}
