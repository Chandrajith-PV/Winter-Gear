import { useState } from 'react'
import { LOCATIONS } from '@/models/constants'
import { emptyShop, validateShop } from '@/models/shop'
import ImageUploader from '@/views/components/ImageUploader'

/** Shared by registration and profile editing. onSubmit(cleanValues) may throw; the message is shown. */
export default function ShopForm({ initial = emptyShop, submitLabel, onSubmit }) {
  const [form, setForm] = useState({ ...emptyShop, ...initial })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const found = validateShop(form)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true); setServerError('')
    try {
      await onSubmit({
        shopName: form.shopName.trim(),
        address: form.address.trim(),
        location: form.location,
        contact: form.contact.trim(),
        images: form.images,
      })
    } catch (err) {
      setServerError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <form className="panel auth-form" onSubmit={submit} noValidate>
      <label>Shop name
        <input value={form.shopName} onChange={set('shopName')} maxLength={80} />
        {errors.shopName && <span className="error-text">{errors.shopName}</span>}
      </label>
      <label>Address
        <input value={form.address} onChange={set('address')} maxLength={200} />
        {errors.address && <span className="error-text">{errors.address}</span>}
      </label>
      <label>Location
        <select value={form.location} onChange={set('location')}>
          {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </select>
        {errors.location && <span className="error-text">{errors.location}</span>}
      </label>
      <label>Contact phone
        <input type="tel" value={form.contact} onChange={set('contact')} placeholder="+91 9876543210" />
        {errors.contact && <span className="error-text">{errors.contact}</span>}
      </label>
      <div>
        <span className="field-label">Shop photos</span>
        <ImageUploader images={form.images} onChange={(images) => setForm((f) => ({ ...f, images }))} kind="shop" />
      </div>
      {serverError && <p className="error-text" role="alert">{serverError}</p>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
    </form>
  )
}
