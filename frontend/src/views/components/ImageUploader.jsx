import { useRef, useState } from 'react'
import { shopOwnerActions } from '@/controllers/shopOwner.controller'
import { MAX_SHOP_IMAGES } from '@/models/shop'

/** Controlled image picker: images = array of URLs, onChange(newArray). Reused for products via `kind`. */
export default function ImageUploader({ images, onChange, kind = 'shop', max = MAX_SHOP_IMAGES }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pick = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, max - images.length)
    e.target.value = ''
    if (!files.length) return
    setBusy(true); setError('')
    try {
      const urls = []
      for (const f of files) urls.push(await shopOwnerActions.uploadImage(f, kind))
      onChange([...images, ...urls])
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <div className="uploader">
      <div className="uploader-grid">
        {images.map((url, i) => (
          <div key={url.slice(-40) + i} className="uploader-thumb">
            <img src={url} alt={`Upload ${i + 1}`} />
            <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(images.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        {images.length < max && (
          <button type="button" className="uploader-add" disabled={busy} onClick={() => input.current.click()}>
            {busy ? 'Uploading…' : '+ Add photo'}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} data-testid="image-input" />
      <p className="note">Up to {max} photos. JPG, PNG or WebP, max 5 MB each.</p>
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  )
}
