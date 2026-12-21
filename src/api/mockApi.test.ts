import { configureApi, createBooking, cancelBooking, getBookings, getSlots, getTemples, resetApi } from './mockApi'
import { istDate, istDateOffset } from './time'

const tomorrow = () => istDateOffset(1)

beforeEach(() => {
  resetApi()
  configureApi({ failureRate: 0, responseLossRate: 0, minDelay: 0, maxDelay: 0 })
})

describe('mockApi', () => {
  it('seeds at least three temples with slots for the next seven days', async () => {
    const temples = await getTemples()
    expect(temples.length).toBeGreaterThanOrEqual(3)
    for (let day = 0; day < 7; day += 1) {
      const slots = await getSlots(temples[0].id, istDateOffset(day))
      expect(slots.length).toBeGreaterThan(0)
    }
    expect(await getSlots(temples[0].id, istDateOffset(7))).toEqual([])
  })

  it('seeds full slots and slots that have already started', async () => {
    const yesterdayNow = new Date(Date.now() - 24 * 60 * 60 * 1000)
    resetApi(yesterdayNow)
    configureApi({ failureRate: 0, responseLossRate: 0, minDelay: 0, maxDelay: 0 })
    const slots = await getSlots('sabarimala', istDate(yesterdayNow))
    await expect(createBooking({ slotId: slots[4].id, name: 'Anu', phone: '9876543210', tickets: 1 })).rejects.toThrow(
      'already started',
    )
    const future = await getSlots('sabarimala', istDate())
    expect(future.some((slot) => slot.remaining === 0)).toBe(true)
  })

  it('books tickets and reduces the remaining count', async () => {
    const [slot] = (await getSlots('guruvayur', tomorrow())).filter((item) => item.remaining === 10)
    const booking = await createBooking({ slotId: slot.id, name: 'Anu', phone: '9876543210', tickets: 3 })
    expect(booking.status).toBe('confirmed')
    const updated = (await getSlots('guruvayur', tomorrow())).find((item) => item.id === slot.id)
    expect(updated?.remaining).toBe(7)
    expect(await getBookings('9876543210')).toHaveLength(1)
  })

  it('returns bookings with the temple name and slot start time', async () => {
    const slot = (await getSlots('guruvayur', tomorrow())).find((item) => item.remaining === 10)!
    await createBooking({ slotId: slot.id, name: 'Anu', phone: '9876543210', tickets: 2 })
    const [booking] = await getBookings('9876543210')
    expect(booking).toMatchObject({ templeName: 'Guruvayur', date: slot.date, startTime: slot.startTime, tickets: 2 })
  })

  it('rejects bookings over the remaining count or in a full slot', async () => {
    const slots = await getSlots('guruvayur', tomorrow())
    const open = slots.find((item) => item.remaining === 10)!
    const full = slots.find((item) => item.remaining === 0)!
    await expect(createBooking({ slotId: open.id, name: 'Anu', phone: '9876543210', tickets: 11 })).rejects.toThrow(
      'Only 10 tickets left',
    )
    await expect(createBooking({ slotId: full.id, name: 'Anu', phone: '9876543210', tickets: 1 })).rejects.toThrow('full')
  })

  it('releases tickets when a booking is cancelled', async () => {
    const slot = (await getSlots('guruvayur', tomorrow())).find((item) => item.remaining === 10)!
    const booking = await createBooking({ slotId: slot.id, name: 'Anu', phone: '9876543210', tickets: 4 })
    const cancelled = await cancelBooking(booking.id)
    expect(cancelled.status).toBe('cancelled')
    const updated = (await getSlots('guruvayur', tomorrow())).find((item) => item.id === slot.id)
    expect(updated?.remaining).toBe(10)
  })

  it('fails calls at the configured rate', async () => {
    configureApi({ failureRate: 1 })
    await expect(getTemples()).rejects.toThrow('Network error')
  })

  it('applies the write but loses the response at the configured response loss rate', async () => {
    const slot = (await getSlots('guruvayur', tomorrow())).find((item) => item.remaining === 10)!
    configureApi({ responseLossRate: 1 })
    await expect(
      createBooking({ slotId: slot.id, name: 'Anu', phone: '9876543210', tickets: 3 }, { idempotencyKey: 'key-1' }),
    ).rejects.toThrow('Network error')
    configureApi({ responseLossRate: 0 })
    expect(await getBookings('9876543210')).toHaveLength(1)
  })

  it('returns the original booking for a repeated idempotency key without booking again', async () => {
    const slot = (await getSlots('guruvayur', tomorrow())).find((item) => item.remaining === 10)!
    const request = { slotId: slot.id, name: 'Anu', phone: '9876543210', tickets: 3 }
    const first = await createBooking(request, { idempotencyKey: 'key-1' })
    const repeat = await createBooking(request, { idempotencyKey: 'key-1' })
    expect(repeat).toEqual(first)
    expect(await getBookings('9876543210')).toHaveLength(1)
    expect((await getSlots('guruvayur', tomorrow())).find((item) => item.id === slot.id)?.remaining).toBe(7)
    await createBooking(request, { idempotencyKey: 'key-2' })
    expect(await getBookings('9876543210')).toHaveLength(2)
  })

  it('rejects a repeated idempotency key with a different request', async () => {
    const slot = (await getSlots('guruvayur', tomorrow())).find((item) => item.remaining === 10)!
    const request = { slotId: slot.id, name: 'Anu', phone: '9876543210', tickets: 3 }
    await createBooking(request, { idempotencyKey: 'key-1' })
    await expect(createBooking({ ...request, tickets: 4 }, { idempotencyKey: 'key-1' })).rejects.toThrow(
      'already used for a different booking',
    )
    expect((await getSlots('guruvayur', tomorrow())).find((item) => item.id === slot.id)?.remaining).toBe(7)
  })

  it('rejects getSlots with an AbortError when its signal is aborted', async () => {
    configureApi({ minDelay: 1000, maxDelay: 1000 })
    const controller = new AbortController()
    const pending = getSlots('sabarimala', istDate(), controller.signal)
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })
})
