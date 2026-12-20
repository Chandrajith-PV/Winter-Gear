// Loads Razorpay's checkout.js and opens its payment popup. Only used when the real backend is on.
const SRC = 'https://checkout.razorpay.com/v1/checkout.js'

function loadScript() {
  if (window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = SRC
    tag.onload = resolve
    tag.onerror = () => reject(new Error('Could not load the payment window. Check your internet connection.'))
    document.head.appendChild(tag)
  })
}

/** Resolves with { razorpay_order_id, razorpay_payment_id, razorpay_signature } or rejects if closed or failed. */
export async function openRazorpay({ keyId, gatewayOrderId, amountPaise, currency, name, email, description }) {
  await loadScript()
  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: keyId,
      order_id: gatewayOrderId,
      amount: amountPaise,
      currency,
      name: 'WinterGear',
      description,
      prefill: { name, email },
      theme: { color: '#0f2b46' },
      handler: resolve,
      modal: { ondismiss: () => reject(Object.assign(new Error('Payment window closed. You have not been charged.'), { dismissed: true })) },
    })
    checkout.on('payment.failed', (res) => reject(new Error(res.error?.description || 'Payment failed. Please try again.')))
    checkout.open()
  })
}
