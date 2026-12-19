import { Route } from 'react-router-dom'
import ProtectedRoute from '@/app/routes/ProtectedRoute'
import ComingSoon from '@/views/components/ComingSoon'

/**
 * Route registry for this feature area.
 * Put pages in src/views/pages/shops/, hooks in src/controllers/, API calls in src/services/.
 * Replace the placeholders below with your real pages.
 */
export default [
  <Route
    key="shop-dashboard"
    path="/shop/dashboard"
    element={<ProtectedRoute roles={['SHOP_OWNER']}><ComingSoon title="Shop dashboard" /></ProtectedRoute>}
  />,
  <Route
    key="shop-register"
    path="/shop/register"
    element={<ProtectedRoute><ComingSoon title="Register your shop" /></ProtectedRoute>}
  />,
]
