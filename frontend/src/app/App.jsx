import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Navbar from '@/views/layouts/Navbar'
import Footer from '@/views/layouts/Footer'
import NotFound from '@/views/pages/customer/NotFound'

// One route file per teammate: nobody edits anyone else's file, so merges stay clean.
import customerRoutes from '@/app/routes/customer.routes'
import shopRoutes from '@/app/routes/shops.routes'
import bookingRoutes from '@/app/routes/booking.routes'
import paymentsAdminRoutes from '@/app/routes/paymentsAdmin.routes'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="app">
      <ScrollToTop />
      <Navbar />
      <main className="main">
        <Routes>
          {customerRoutes}
          {shopRoutes}
          {bookingRoutes}
          {paymentsAdminRoutes}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
