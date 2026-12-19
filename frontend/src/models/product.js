import { CATEGORIES } from '@/models/constants'

// Pure rules for a shop owner's products. They mirror the backend validation (ownerProduct.service.js).
export const MAX_PRODUCT_IMAGES = 4
export const MAX_SIZES = 10
export const MAX_SIZE_LENGTH = 20
export const PRODUCT_STATUS = { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE' }

export const emptyProduct = {
  name: '',
  category: CATEGORIES[0],
  description: '',
  sizes: '', // typed as "7, 8, 9"
  rentalPricePerDay: '',
  securityDeposit: '',
  images: [],
}

/** "7, 8 ,9" -> ['7', '8', '9'] */
export const parseSizes = (text) => String(text || '').split(',').map((s) => s.trim()).filter(Boolean)

const toNumber = (v) => (typeof v === 'number' ? v : String(v ?? '').trim() === '' ? NaN : Number(v))

/** Form values (text fields) -> the object the API expects. */
export function toProductPayload(f) {
  return {
    name: f.name.trim(),
    category: f.category,
    description: f.description.trim(),
    sizes: Array.isArray(f.sizes) ? f.sizes : parseSizes(f.sizes),
    rentalPricePerDay: toNumber(f.rentalPricePerDay),
    securityDeposit: toNumber(f.securityDeposit),
    images: f.images,
  }
}

/** A saved product -> form values (for the edit page). */
export const productToForm = (p) => ({
  name: p.name,
  category: p.category,
  description: p.description || '',
  sizes: (p.sizes || []).join(', '),
  rentalPricePerDay: String(p.rentalPricePerDay),
  securityDeposit: String(p.securityDeposit),
  images: p.images || [],
})

/** A saved product -> API payload with a new status (used to deactivate or reactivate from the list). */
export const productToPayload = (p, status) => ({
  name: p.name,
  category: p.category,
  description: p.description || '',
  sizes: p.sizes,
  rentalPricePerDay: p.rentalPricePerDay,
  securityDeposit: p.securityDeposit,
  images: p.images || [],
  status,
})

/** Checks an API payload (see toProductPayload). Returns field -> message. Empty object means valid. */
export function validateProduct(p) {
  const e = {}
  if (p.name.length < 2 || p.name.length > 80) e.name = 'Name must be 2 to 80 characters.'
  if (!CATEGORIES.includes(p.category)) e.category = 'Choose a category.'
  if (p.description.length > 500) e.description = 'Description can be at most 500 characters.'
  if (p.sizes.length < 1 || p.sizes.length > MAX_SIZES) e.sizes = `Enter 1 to ${MAX_SIZES} sizes, separated by commas.`
  else if (p.sizes.some((s) => s.length > MAX_SIZE_LENGTH)) e.sizes = `Each size can be at most ${MAX_SIZE_LENGTH} characters.`
  else if (new Set(p.sizes).size !== p.sizes.length) e.sizes = 'Sizes must be different from each other.'
  if (!Number.isFinite(p.rentalPricePerDay) || p.rentalPricePerDay <= 0) e.rentalPricePerDay = 'Enter a price greater than 0.'
  if (!Number.isFinite(p.securityDeposit) || p.securityDeposit < 0) e.securityDeposit = 'Enter a deposit of 0 or more.'
  if (p.images.length > MAX_PRODUCT_IMAGES) e.images = `You can add up to ${MAX_PRODUCT_IMAGES} photos.`
  return e
}

export const firstError = (errors) => Object.values(errors)[0]

/** "P" + 8 uppercase hex, same as the backend. Used by mock mode only. */
export const newProductId = () => `P${Math.random().toString(16).slice(2, 10).toUpperCase().padEnd(8, '0')}`
