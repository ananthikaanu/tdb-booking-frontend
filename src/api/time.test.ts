import { formatIstDate, formatIstTime } from './time'

describe('IST formatting', () => {
  const deviceZone = process.env.TZ

  afterEach(() => {
    process.env.TZ = deviceZone
  })

  it('formats a UTC instant in Asia/Kolkata whatever the device time zone', () => {
    process.env.TZ = 'America/Los_Angeles'
    const instant = '2026-12-25T23:45:00.000Z'
    expect(formatIstTime(instant)).toBe('05:15 AM')
    expect(formatIstDate(instant)).toBe('Sat, 26 Dec 2026')
  })
})
