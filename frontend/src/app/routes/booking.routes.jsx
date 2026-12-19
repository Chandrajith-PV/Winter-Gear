import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import ComingSoon from '@/views/components/ComingSoon'

/**
 * Route registry for this feature area.
 * Pages in src/views/pages/booking/. Business rules (overlap, date ranges) in src/models/.
 * The cart already holds startDate/endDate/size/quantity per item (src/models/cart.js).
 */
export default [
  <Route
    key="my-bookings"
    path="/bookings"
    element={<ProtectedRoute><ComingSoon title="My bookings" /></ProtectedRoute>}
  />,
]
