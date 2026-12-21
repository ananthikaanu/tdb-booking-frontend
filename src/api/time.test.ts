import { formatIstDate, formatIstTime } from './time'

describe('IST formatting', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('formats a UTC instant in Asia/Kolkata whatever the device time zone', () => {
    vi.stubEnv('TZ', 'America/Los_Angeles')
    const instant = '2026-12-25T23:45:00.000Z'
    expect(formatIstTime(instant)).toBe('05:15 AM')
    expect(formatIstDate(instant)).toBe('Sat, 26 Dec 2026')
  })
})
