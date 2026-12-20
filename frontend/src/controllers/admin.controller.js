import { adminService } from '@/services/admin.service'
import { useAsync } from '@/controllers/useAsync'

export const useAdminStats = () => useAsync(() => adminService.stats(), [])
export const useAdminShops = (status) => useAsync(() => adminService.shops(status), [status])
export const useAdminPayments = () => useAsync(() => adminService.payments(), [])
export const useAdminBookings = () => useAsync(() => adminService.bookings(), [])
export const setShopStatus = (shopId, status) => adminService.setShopStatus(shopId, status)
export const refundPayment = (paymentId) => adminService.refund(paymentId)

export const useAdminCustomers = () => useAsync(() => adminService.customers(), [])
export const useAdminProducts = () => useAsync(() => adminService.products(), [])
export const setCustomerStatus = (id, status) => adminService.setCustomerStatus(id, status)
export const moderateProduct = (id, status) => adminService.moderateProduct(id, status)
