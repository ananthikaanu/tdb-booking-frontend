import { isBookableDate } from './useBookingFilters'

const now = new Date('2026-12-21T06:00:00Z')

describe('isBookableDate', () => {
  it('accepts dates from today to six days ahead in IST', () => {
    expect(isBookableDate('2026-12-21', now)).toBe(true)
    expect(isBookableDate('2026-12-27', now)).toBe(true)
  })

  it('rejects missing, malformed and out-of-range dates', () => {
    expect(isBookableDate(null, now)).toBe(false)
    expect(isBookableDate('2026-12-20', now)).toBe(false)
    expect(isBookableDate('2026-12-28', now)).toBe(false)
    expect(isBookableDate('2026-12-2x', now)).toBe(false)
    expect(isBookableDate('2026-02-30', now)).toBe(false)
  })
})
