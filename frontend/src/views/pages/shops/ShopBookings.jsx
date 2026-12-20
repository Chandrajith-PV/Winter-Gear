import { useState } from 'react'
import { useShopBookings, decideShopBooking, processShopQr } from '@/controllers/shopBooking.controller'
import { bookingStatusLabel } from '@/models/booking'
import { Loader, ErrorBox, Empty } from '@/views/components/State'

export default function ShopBookings() {
  const { data, loading, error, reload } = useShopBookings()
  const [busy, setBusy] = useState('')
  const [qrText, setQrText] = useState('')
  const [action, setAction] = useState('PICKUP')
  const [damageQuantity, setDamageQuantity] = useState('0')
  const [damageNote, setDamageNote] = useState('')
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState('')

  const decide = async (booking, decision) => {
    setBusy(booking.shopBookingId); setFailure(''); setMessage('')
    try { await decideShopBooking(booking.shopBookingId, decision); setMessage(`Booking ${decision.toLowerCase()}.`); reload() }
    catch (e) { setFailure(e.message) } finally { setBusy('') }
  }
  const scan = async (e) => {
    e.preventDefault(); setBusy('qr'); setFailure(''); setMessage('')
    const match = qrText.trim().match(/^WG1:([^:]+):([a-f0-9]+)$/i)
    if (!match) { setFailure('QR text is not in the expected WinterGear format. Scan or paste the full QR content.'); setBusy(''); return }
    try {
      const result = await processShopQr({ shopBookingId: match[1], qrToken: match[2], action, damageQuantity: Number(damageQuantity), damageNote })
      setMessage(`Booking ${result.shopBookingId} marked ${result.bookingStatus.toLowerCase()}.`); setQrText(''); setDamageQuantity('0'); setDamageNote(''); reload()
    } catch (err) { setFailure(err.message) } finally { setBusy('') }
  }

  if (loading) return <div className="container section"><Loader /></div>
  if (error) return <div className="container section"><ErrorBox message={error.message} onRetry={reload} /></div>
  const items = data?.items || []
  return <div className="container section narrow-wide">
    <h1>Shop bookings</h1>
    <p className="muted">Accept or reject paid reservations. At pickup and return, use a QR scanner that types the QR contents into the field below. A camera scanner is not included in this build.</p>
    {message && <p className="success-text" role="status">{message}</p>}{failure && <p className="error-text" role="alert">{failure}</p>}
    <section className="panel">
      <h2>Verify pickup / return QR</h2>
      <form onSubmit={scan} className="form-grid">
        <label>QR content<input value={qrText} onChange={e => setQrText(e.target.value)} placeholder="WG1:BOOKING_ID:QR_TOKEN" required /></label>
        <label>Action<select value={action} onChange={e => setAction(e.target.value)}><option value="PICKUP">Pickup / collect</option><option value="RETURN">Return</option></select></label>
        {action === 'RETURN' && <>
          <label>Damaged quantity (total across this booking)<input type="number" min="0" step="1" value={damageQuantity} onChange={e => setDamageQuantity(e.target.value)} /></label>
          <label>Damage note<input value={damageNote} onChange={e => setDamageNote(e.target.value)} maxLength="500" placeholder="Describe damage or missing items" /></label>
        </>}
        <button className="btn btn-accent" disabled={busy === 'qr'}>{busy === 'qr' ? 'Verifying…' : 'Verify QR and update booking'}</button>
      </form>
    </section>
    <section className="admin-stats"><div className="panel stat"><span className="muted small">Gross rental revenue (paid)</span><strong>₹{items.filter(b => b.paymentStatus === 'PAID').reduce((sum,b) => sum + Number(b.rentalAmount || 0), 0).toLocaleString('en-IN')}</strong></div><div className="panel stat"><span className="muted small">Refundable deposits collected</span><strong>₹{items.filter(b => b.paymentStatus === 'PAID').reduce((sum,b) => sum + Number(b.securityDeposit || 0), 0).toLocaleString('en-IN')}</strong></div></section>
    <p className="note">These are gross booking amounts, not final payouts. Platform commission and payout settlement are not automated in this demo.</p>
    <h2>Reservations</h2>
    {!items.length ? <Empty title="No bookings yet" /> : items.map(b => <section className="panel booking-card" key={b.shopBookingId}>
      <div className="row-between"><h3>{b.shopBookingId}</h3><span className="chip chip-sm">{bookingStatusLabel(b.bookingStatus)}</span></div>
      <p className="muted small">{b.pickupDate} – {b.returnDate} · {b.customerId}</p>
      <ul className="booking-items">{b.items.map((i,n) => <li key={n}>{i.productName} · size {i.size} · qty {i.quantity}</li>)}</ul>
      <p className="small">Shop decision: {b.shopDecisionStatus || 'Awaiting decision'}</p>
      {b.bookingStatus === 'CONFIRMED' && !b.shopDecisionStatus && <div className="chips">
        <button className="btn btn-accent btn-sm" disabled={!!busy} onClick={() => decide(b,'ACCEPTED')}>Accept</button>
        <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => window.confirm('Reject this booking? Admin will handle the refund.') && decide(b,'REJECTED')}>Reject</button>
      </div>}
      {b.damageQuantity > 0 && <p className="error-text">Damage recorded: {b.damageQuantity} · {b.damageNote}</p>}
    </section>)}
  </div>
}
