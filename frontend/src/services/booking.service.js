import { api } from '@/services/http'
import { useMockApi } from '@/config'
import { mockBooking } from '@/services/mock/mockBooking'

export const bookingService = {
  checkAvailability: (items) => useMockApi ? mockBooking.checkAvailability(items) : api('/availability/check', { method: 'POST', body: { items } }),
}
