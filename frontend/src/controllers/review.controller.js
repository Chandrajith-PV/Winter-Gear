import { useAsync } from '@/controllers/useAsync'
import { reviewService } from '@/services/review.service'
export const useShopReviews = (shopId) => useAsync(() => reviewService.shop(shopId), [shopId])
export const createReview = (body) => reviewService.create(body)
