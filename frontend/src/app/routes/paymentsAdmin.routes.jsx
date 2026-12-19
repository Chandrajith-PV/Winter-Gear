import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import ComingSoon from '@/views/components/ComingSoon'

/**
 * Route registry for this feature area.
 * Pages in src/views/pages/payments-admin/. The cart's checkout button links to /checkout.
 */
export default [
  <Route
    key="checkout"
    path="/checkout"
    element={<ProtectedRoute><ComingSoon title="Checkout and payment" /></ProtectedRoute>}
  />,
  <Route
    key="admin"
    path="/admin"
    element={<ProtectedRoute roles={['ADMIN']}><ComingSoon title="Admin dashboard" /></ProtectedRoute>}
  />,
]
