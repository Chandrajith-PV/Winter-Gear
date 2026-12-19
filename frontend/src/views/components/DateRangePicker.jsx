import { useMemo } from 'react'
import { toISODate } from '@/models/stock'
import { MAX_RENTAL_DAYS, validateBookingRange } from '@/models/booking'

export default function DateRangePicker({ value, onChange }) {
  const today = toISODate(new Date())
  const problem = useMemo(() => validateBookingRange(value.startDate, value.endDate), [value.startDate, value.endDate])
  const days = value.startDate && value.endDate ? Math.round((Date.parse(`${value.endDate}T00:00:00Z`) - Date.parse(`${value.startDate}T00:00:00Z`)) / 86400000) + 1 : 0
  const changeStart = (startDate) => onChange({ startDate, endDate: value.endDate < startDate ? startDate : value.endDate })
  return <div className="date-range-picker">
    <label>Pickup date<input type="date" min={today} value={value.startDate} onChange={(e) => changeStart(e.target.value)} /></label>
    <label>Return date<input type="date" min={value.startDate || today} value={value.endDate} onChange={(e) => onChange({ ...value, endDate: e.target.value })} /></label>
    <p className="note">{days > 0 ? `${days} rental day${days === 1 ? '' : 's'}` : 'Choose your rental dates.'} (maximum {MAX_RENTAL_DAYS} days)</p>
    {problem && <p className="error-text">{problem}</p>}
  </div>
}
