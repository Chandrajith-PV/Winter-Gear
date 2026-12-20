import { useAsync } from '@/controllers/useAsync'
import { shopBookingService } from '@/services/shopBooking.service'
export const useShopBookings = () => useAsync(() => shopBookingService.mine(), [])
export const decideShopBooking = (id, decision) => shopBookingService.decide(id, decision)
export const processShopQr = (body) => shopBookingService.qr(body)
