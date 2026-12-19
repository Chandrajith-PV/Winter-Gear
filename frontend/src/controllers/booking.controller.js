import { useEffect, useState } from 'react'
import { bookingService } from '@/services/booking.service'
import { useAsync } from '@/controllers/useAsync'
import { isCompleteBookingLine } from '@/models/booking'

export function useAvailability(items) {
  const [state, setState] = useState({ data: null, loading: false, error: null })
  const signature = JSON.stringify(items)
  useEffect(() => {
    if (!items.length || items.some((item) => !isCompleteBookingLine(item))) {
      setState({ data: null, loading: false, error: null })
      return undefined
    }
    let active = true
    setState({ data: null, loading: true, error: null })
    const timer = setTimeout(() => {
      bookingService.checkAvailability(items).then(
        (data) => active && setState({ data, loading: false, error: null }),
        (error) => active && setState({ data: null, loading: false, error })
      )
    }, 400)
    return () => { active = false; clearTimeout(timer) }
  }, [signature])
  return state
}

export const useOrder = (orderId) => useAsync(() => bookingService.getOrder(orderId), [orderId])
export const useMyBookings = () => useAsync(() => bookingService.myBookings(), [])
export const createOrder = (items) => bookingService.createOrder(items)
export const cancelOrder = (orderId) => bookingService.cancelOrder(orderId)
