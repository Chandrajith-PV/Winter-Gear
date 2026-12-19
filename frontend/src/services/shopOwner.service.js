import { api } from '@/services/http'
import { mockShopOwner } from '@/services/mock/mockShopOwner'
import { useMockApi } from '@/config'
import { validateImageFile } from '@/models/shop'

export const shopOwnerService = {
  /** The logged-in owner's shop, or null if they have not registered one. */
  async getMine() {
    if (useMockApi) return mockShopOwner.getMine()
    try {
      return await api('/shops/mine', { auth: true })
    } catch (err) {
      if (err.status === 404) return null
      throw err
    }
  },

  register: (input) => (useMockApi ? mockShopOwner.register(input) : api('/shops', { method: 'POST', body: input, auth: true })),

  update: (input) => (useMockApi ? mockShopOwner.update(input) : api('/shops/mine', { method: 'PUT', body: input, auth: true })),

  /**
   * Uploads one image and returns its URL.
   * Real mode: ask the API for a presigned URL, then PUT the file straight to S3.
   * `kind` is 'shop' or 'product' (the products branch reuses this).
   */
  async uploadImage(file, kind = 'shop') {
    const problem = validateImageFile(file)
    if (problem) throw new Error(problem)
    if (useMockApi) return mockShopOwner.uploadImage(file)

    const { uploadUrl, publicUrl, headers } = await api('/uploads/presign', {
      method: 'POST',
      auth: true,
      body: { kind, contentType: file.type, size: file.size },
    })
    const res = await fetch(uploadUrl, { method: 'PUT', headers, body: file })
    if (!res.ok) throw new Error('Image upload failed. Please try again.')
    return publicUrl
  },
}
