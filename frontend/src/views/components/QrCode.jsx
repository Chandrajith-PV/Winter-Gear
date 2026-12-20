import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** Draws a QR code for any text. Rendered in the browser, nothing is sent anywhere. */
export default function QrCode({ text, size = 160, label = 'Booking QR code' }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let active = true
    QRCode.toDataURL(text, { width: size, margin: 1 }).then((url) => active && setSrc(url), () => active && setSrc(''))
    return () => { active = false }
  }, [text, size])
  return src ? <img className="qr" src={src} width={size} height={size} alt={label} /> : <div className="qr qr-empty" style={{ width: size, height: size }} />
}
