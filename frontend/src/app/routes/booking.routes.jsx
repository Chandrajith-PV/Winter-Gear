import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import MyBookings from '@/views/pages/booking/MyBookings'
import OrderDetail from '@/views/pages/booking/OrderDetail'

/**
 * Route registry for this feature area.
 * Pages in src/views/pages/booking/. Business rules (overlap, date ranges) in src/models/.
 * The cart already holds startDate/endDate/size/quantity per item (src/models/cart.js).
 */
export default [
  <Route key="my-bookings" path="/bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />,
  <Route key="order-detail" path="/orders/:orderId" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />,
]
