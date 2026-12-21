import { TZDate } from '@date-fns/tz'
import { addDays, startOfDay } from 'date-fns'
import { nanoid } from 'nanoid'
import { slotStatus } from './slots'
import { IST, istDate } from './time'
import type { Booking, BookingDetails, BookingRequest, Slot, Temple } from './types'
import { INDIAN_MOBILE } from './validation'

export type ApiErrorCode =
  | 'network'
  | 'slotNotFound'
  | 'nameRequired'
  | 'phoneInvalid'
  | 'ticketsMin'
  | 'slotStarted'
  | 'slotFull'
  | 'ticketsLeft'
  | 'keyReused'
  | 'bookingNotFound'
  | 'alreadyCancelled'
  | 'cancelStarted'

export class ApiError extends Error {
  code: ApiErrorCode
  params: Record<string, number>

  constructor(code: ApiErrorCode, message: string, params: Record<string, number> = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.params = params
  }
}

type ApiConfig = {
  failureRate: number
  responseLossRate: number
  minDelay: number
  maxDelay: number
}

export type CreateBookingOptions = {
  idempotencyKey?: string
}

const DEFAULT_CONFIG: ApiConfig = { failureRate: 0.2, responseLossRate: 0.05, minDelay: 200, maxDelay: 1500 }

const TEMPLES: Temple[] = [
  { id: 'sabarimala', name: 'Sabarimala' },
  { id: 'guruvayur', name: 'Guruvayur' },
  { id: 'padmanabhaswamy', name: 'Sree Padmanabhaswamy' },
]

const SLOT_HOURS = [5, 9, 13, 17, 20]
const SLOT_CAPACITY = 50
const SEED_REMAINING = [0, 10, 25, 40, 50]
const DAYS = 7

let config: ApiConfig = { ...DEFAULT_CONFIG }
let slots: Slot[] = []
let bookings: Booking[] = []
let bookingsByKey = new Map<string, { request: string; booking: Booking }>()

function seedSlots(now: Date): Slot[] {
  const today = startOfDay(new TZDate(now, IST))
  return TEMPLES.flatMap((temple) =>
    Array.from({ length: DAYS }, (_, day) => addDays(today, day)).flatMap((day) =>
      SLOT_HOURS.map((hour, index) => {
        const start = new TZDate(day, IST)
        start.setHours(hour, 0, 0, 0)
        return {
          id: `${temple.id}-${istDate(start)}-${hour}`,
          templeId: temple.id,
          date: istDate(start),
          startTime: start.toISOString(),
          capacity: SLOT_CAPACITY,
          remaining: SEED_REMAINING[index],
        }
      }),
    ),
  )
}

export function configureApi(next: Partial<ApiConfig>): void {
  config = { ...config, ...next }
}

export function resetApi(now: Date = new Date()): void {
  config = { ...DEFAULT_CONFIG }
  slots = seedSlots(now)
  bookings = []
  bookingsByKey = new Map()
}

resetApi()

function abortError(): DOMException {
  return new DOMException('Request aborted.', 'AbortError')
}

function request<T>(handler: () => T, signal?: AbortSignal): Promise<T> {
  const { failureRate, responseLossRate, minDelay, maxDelay } = config
  const delay = minDelay + Math.random() * (maxDelay - minDelay)
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError())
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      reject(abortError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      if (Math.random() < failureRate) {
        reject(new ApiError('network', 'Network error. Please try again.'))
        return
      }
      try {
        const result = structuredClone(handler())
        if (Math.random() < responseLossRate) {
          reject(new ApiError('network', 'Network error. Please try again.'))
          return
        }
        resolve(result)
      } catch (error) {
        reject(error)
      }
    }, delay)
  })
}

export function getTemples(): Promise<Temple[]> {
  return request(() => TEMPLES)
}

export function getSlots(templeId: string, date: string, signal?: AbortSignal): Promise<Slot[]> {
  return request(() => slots.filter((slot) => slot.templeId === templeId && slot.date === date), signal)
}

export function createBooking(input: BookingRequest, { idempotencyKey }: CreateBookingOptions = {}): Promise<Booking> {
  return request(() => {
    const request = JSON.stringify([input.slotId, input.name, input.phone, input.tickets])
    const existing = idempotencyKey ? bookingsByKey.get(idempotencyKey) : undefined
    if (existing && existing.request !== request) throw new ApiError('keyReused', 'This booking key was already used for a different booking.')
    if (existing) return existing.booking
    const slot = slots.find((item) => item.id === input.slotId)
    if (!slot) throw new ApiError('slotNotFound', 'Slot not found.')
    if (!input.name.trim()) throw new ApiError('nameRequired', 'Name is required.')
    if (!INDIAN_MOBILE.test(input.phone)) throw new ApiError('phoneInvalid', 'Enter a valid 10-digit mobile number.')
    if (!Number.isInteger(input.tickets) || input.tickets < 1) throw new ApiError('ticketsMin', 'Book at least 1 ticket.')
    const status = slotStatus(slot)
    if (status === 'started') throw new ApiError('slotStarted', 'This slot has already started.')
    if (status === 'full') throw new ApiError('slotFull', 'This slot is full.')
    if (input.tickets > slot.remaining) throw new ApiError('ticketsLeft', `Only ${slot.remaining} tickets left in this slot.`, { remaining: slot.remaining })
    slot.remaining -= input.tickets
    const booking: Booking = {
      id: nanoid(10),
      slotId: slot.id,
      templeId: slot.templeId,
      name: input.name.trim(),
      phone: input.phone,
      tickets: input.tickets,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    }
    bookings.push(booking)
    if (idempotencyKey) bookingsByKey.set(idempotencyKey, { request, booking })
    return booking
  })
}

function withDetails(booking: Booking): BookingDetails {
  const slot = slots.find((item) => item.id === booking.slotId)
  const temple = TEMPLES.find((item) => item.id === booking.templeId)
  return { ...booking, templeName: temple?.name ?? booking.templeId, date: slot?.date ?? '', startTime: slot?.startTime ?? '' }
}

export function getBookings(phone: string): Promise<BookingDetails[]> {
  return request(() =>
    bookings
      .filter((booking) => booking.phone === phone)
      .map(withDetails)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  )
}

export function cancelBooking(bookingId: string): Promise<BookingDetails> {
  return request(() => {
    const booking = bookings.find((item) => item.id === bookingId)
    if (!booking) throw new ApiError('bookingNotFound', 'Booking not found.')
    if (booking.status === 'cancelled') throw new ApiError('alreadyCancelled', 'Booking is already cancelled.')
    const slot = slots.find((item) => item.id === booking.slotId)
    if (slot && slotStatus(slot) === 'started') throw new ApiError('cancelStarted', 'This slot has already started and cannot be cancelled.')
    booking.status = 'cancelled'
    if (slot) slot.remaining += booking.tickets
    return withDetails(booking)
  })
}
