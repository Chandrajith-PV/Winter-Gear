export const PAYMENT_LABEL = {
  CREATED: 'Started', PAID: 'Paid', FAILED: 'Failed', REFUNDED: 'Refunded', REFUND_REQUIRED: 'Refund needed', PENDING: 'Not paid',
}
export const paymentLabel = (status) => PAYMENT_LABEL[status] || status
export const SHOP_STATUS_LABEL = { PENDING: 'Waiting for review', APPROVED: 'Approved', REJECTED: 'Rejected', SUSPENDED: 'Suspended' }
export const shopStatusLabel = (status) => SHOP_STATUS_LABEL[status] || status

/** Text stored inside a booking's QR code. A shop later reads it and asks the server to verify the token. */
export const qrPayload = (booking) => `WG1:${booking.shopBookingId}:${booking.qrToken}`

export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
export const isPaid = (order) => order?.paymentStatus === 'PAID'
export const canRefund = (payment) => payment?.status === 'PAID' || payment?.status === 'REFUND_REQUIRED'
