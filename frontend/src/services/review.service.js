import { api } from '@/services/http'
export const reviewService = {
  create: (body) => api('/reviews', { method: 'POST', body, auth: true }),
  shop: (shopId) => api(`/shops/${encodeURIComponent(shopId)}/reviews`),
}
