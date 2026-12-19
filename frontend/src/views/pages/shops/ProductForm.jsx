import { useState } from 'react'
import { CATEGORIES } from '@/models/constants'
import { emptyProduct, toProductPayload, validateProduct, MAX_PRODUCT_IMAGES, MAX_SIZES } from '@/models/product'
import ImageUploader from '@/views/components/ImageUploader'

/** Shared by "add product" and "edit product". onSubmit(payload) may throw; the message is shown. */
export default function ProductForm({ initial = emptyProduct, submitLabel, onSubmit }) {
  const [form, setForm] = useState({ ...emptyProduct, ...initial })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const payload = toProductPayload(form)
    const found = validateProduct(payload)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true); setServerError('')
    try {
      await onSubmit(payload)
    } catch (err) {
      setServerError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <form className="panel auth-form" onSubmit={submit} noValidate>
      <label>Product name
        <input value={form.name} onChange={set('name')} maxLength={80} />
        {errors.name && <span className="error-text">{errors.name}</span>}
      </label>
      <label>Category
        <select value={form.category} onChange={set('category')}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        {errors.category && <span className="error-text">{errors.category}</span>}
      </label>
      <label>Description
        <textarea rows={4} value={form.description} onChange={set('description')} maxLength={500} />
        <span className="note">{form.description.length} / 500</span>
        {errors.description && <span className="error-text">{errors.description}</span>}
      </label>
      <label>Sizes (separate with commas)
        <input value={form.sizes} onChange={set('sizes')} placeholder="7, 8, 9, 10" />
        <span className="note">Up to {MAX_SIZES} sizes, for example 7, 8, 9 or S, M, L.</span>
        {errors.sizes && <span className="error-text">{errors.sizes}</span>}
      </label>
      <div className="form-grid">
        <label>Rental price per day (₹)
          <input type="number" min="0" step="any" inputMode="decimal" value={form.rentalPricePerDay} onChange={set('rentalPricePerDay')} />
          {errors.rentalPricePerDay && <span className="error-text">{errors.rentalPricePerDay}</span>}
        </label>
        <label>Refundable security deposit (₹)
          <input type="number" min="0" step="any" inputMode="decimal" value={form.securityDeposit} onChange={set('securityDeposit')} />
          {errors.securityDeposit && <span className="error-text">{errors.securityDeposit}</span>}
        </label>
      </div>
      <div>
        <span className="field-label">Photos</span>
        <ImageUploader images={form.images} onChange={(images) => setForm((f) => ({ ...f, images }))} kind="product" max={MAX_PRODUCT_IMAGES} />
        {errors.images && <span className="error-text">{errors.images}</span>}
      </div>
      {serverError && <p className="error-text" role="alert">{serverError}</p>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
    </form>
  )
}
