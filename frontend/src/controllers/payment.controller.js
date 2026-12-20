import { paymentService } from '@/services/payment.service'
import { MOCK_SIGNATURE } from '@/services/mock/mockPayments'
import { useMockApi } from '@/config'
import { useAsync } from '@/controllers/useAsync'

export const useInvoice = (orderId) => useAsync(() => paymentService.getInvoice(orderId), [orderId])
export const startPayment = (orderId) => paymentService.create(orderId)
export const confirmPayment = (session, gatewayResult) => paymentService.verify({ paymentId: session.paymentId, ...gatewayResult })

// Production demo mode: the backend validates this fixed demo signature. No real gateway is called.
export const mockGatewaySuccess = (session) =>
  confirmPayment(session, { demo_order_id: session.gatewayOrderId, demo_payment_id: 'demo_pay_' + Math.random().toString(36).slice(2, 10), demo_signature: useMockApi ? MOCK_SIGNATURE : 'demo_ok' })
export const mockGatewayFailure = (session) => paymentService.mockFail(session.paymentId)
export const usesMockGateway = true
