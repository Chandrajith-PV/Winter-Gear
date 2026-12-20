import { api } from '@/services/http'
import { useMockApi } from '@/config'
import { mockPayments } from '@/services/mock/mockPayments'

export const paymentService = {
  create: (orderId) => useMockApi ? mockPayments.create(orderId) : api('/payments/create', { method: 'POST', body: { orderId }, auth: true }),
  verify: (body) => useMockApi ? mockPayments.verify(body) : api('/payments/verify', { method: 'POST', body, auth: true }),
  getInvoice: (orderId) => useMockApi ? mockPayments.invoice(orderId) : api(`/orders/${encodeURIComponent(orderId)}/invoice`, { auth: true }),
  // demo gateway only: a pretend "card declined" (the real backend simply keeps the order unpaid)
  mockFail: (paymentId) => useMockApi ? mockPayments.fail(paymentId) : Promise.resolve(),
}
