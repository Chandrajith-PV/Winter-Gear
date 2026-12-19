import { LOCATIONS } from '@/models/constants'

export const MAX_SHOP_IMAGES = 5
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const emptyShop = { shopName: '', address: '', location: LOCATIONS[0], contact: '', images: [] }

/** Returns an object of field -> message. Empty object means valid. Mirrors the backend rules. */
export function validateShop(f) {
  const e = {}
  const name = f.shopName.trim()
  const address = f.address.trim()
  if (name.length < 2 || name.length > 80) e.shopName = 'Shop name must be 2 to 80 characters.'
  if (address.length < 5 || address.length > 200) e.address = 'Address must be 5 to 200 characters.'
  if (!LOCATIONS.includes(f.location)) e.location = 'Choose a location.'
  if (!/^\+?[0-9 ()-]{8,18}$/.test(f.contact.trim())) e.contact = 'Enter a valid phone number, e.g. +91 9876543210.'
  return e
}

export function validateImageFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Only JPG, PNG or WebP images are allowed.'
  if (file.size > MAX_IMAGE_BYTES) return 'Each image must be 5 MB or smaller.'
  return null
}
