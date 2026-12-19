// Browser-only stand-in for the shop owner endpoints, used until VITE_API_URL is set.
import { auth, promoteMockUser } from '@/services/auth.service'

const KEY = 'wg_mock_shops' // { [ownerSub]: shop }
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const write = (v) => localStorage.setItem(KEY, JSON.stringify(v))
const me = async () => {
  const u = await auth.current()
  if (!u) throw new Error('Please log in first.')
  return u
}

// Shrinks the photo so it fits in localStorage, and returns a data URL.
const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, 640 / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => reject(new Error('Could not read that image.'))
    img.src = url
  })

export const mockShopOwner = {
  async getMine() {
    await delay(150)
    const user = await me()
    return read()[user.sub] || null
  },
  async register(input) {
    await delay()
    const user = await me()
    const shops = read()
    if (shops[user.sub]) throw new Error('You have already registered a shop')
    const shop = {
      shopId: `S${Math.random().toString(16).slice(2, 10).toUpperCase()}`,
      ownerId: user.sub,
      ...input,
      approvalStatus: 'PENDING',
      rating: 0,
      createdAt: new Date().toISOString(),
    }
    write({ ...shops, [user.sub]: shop })
    promoteMockUser(user.sub)
    return shop
  },
  async update(input) {
    await delay()
    const user = await me()
    const shops = read()
    const shop = shops[user.sub]
    if (!shop) throw new Error('You have not registered a shop yet')
    const updated = { ...shop, ...input, approvalStatus: shop.approvalStatus === 'REJECTED' ? 'PENDING' : shop.approvalStatus }
    write({ ...shops, [user.sub]: updated })
    return updated
  },
  async uploadImage(file) {
    await delay(200)
    return toDataUrl(file)
  },
}
