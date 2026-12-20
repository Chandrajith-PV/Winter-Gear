import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import Checkout from '@/views/pages/payments-admin/Checkout'
import Invoice from '@/views/pages/payments-admin/Invoice'
import AdminDashboard from '@/views/pages/payments-admin/AdminDashboard'

/**
 * Route registry for this feature area.
 * Pages in src/views/pages/payments-admin/. The order page links to /checkout?orderId=...
 */
export default [
  <Route key="checkout" path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />,
  <Route key="invoice" path="/orders/:orderId/invoice" element={<ProtectedRoute><Invoice /></ProtectedRoute>} />,
  <Route key="admin" path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />,
]
