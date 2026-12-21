import { isMatch } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import { useTemples } from '../api/queries'
import { istDate, istDateOffset } from '../api/time'

export const BOOKING_DAYS = 7

export function isBookableDate(date: string | null, now: Date = new Date()): date is string {
  return (
    date !== null &&
    isMatch(date, 'yyyy-MM-dd') &&
    date >= istDateOffset(0, now) &&
    date <= istDateOffset(BOOKING_DAYS - 1, now)
  )
}

export function useBookingFilters() {
  const [params, setParams] = useSearchParams()
  const temples = useTemples()
  const requestedTemple = params.get('temple') ?? ''
  const requestedDate = params.get('date')
  const templeId = temples.data?.some((temple) => temple.id === requestedTemple) ? requestedTemple : ''
  const date = isBookableDate(requestedDate) ? requestedDate : istDate()

  const setFilters = (nextTempleId: string, nextDate: string) => {
    if (!isBookableDate(nextDate)) return
    setParams(nextTempleId ? { temple: nextTempleId, date: nextDate } : { date: nextDate })
  }

  return { templeId, date, setFilters }
}
