import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError, cancelBooking, getBookings } from '../api/mockApi'
import type { BookingDetails } from '../api/types'
import { renderWithClient } from '../test/render'
import { MyBookingsPage } from './MyBookingsPage'

vi.mock('../api/mockApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/mockApi')>()
  return { ...actual, getBookings: vi.fn(), cancelBooking: vi.fn() }
})

const hour = 60 * 60 * 1000

function booking(overrides: Partial<BookingDetails>): BookingDetails {
  return {
    id: 'b1',
    slotId: 'guruvayur-slot',
    templeId: 'guruvayur',
    templeName: 'Guruvayur',
    name: 'Anu',
    phone: '9876543210',
    tickets: 2,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    date: '',
    startTime: new Date(Date.now() + 24 * hour).toISOString(),
    ...overrides,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function showBookings(bookings: BookingDetails[]) {
  vi.mocked(getBookings).mockResolvedValue(bookings)
  const user = userEvent.setup()
  renderWithClient(<MyBookingsPage />)
  await user.type(screen.getByLabelText('Mobile number'), '9876543210')
  await user.click(screen.getByRole('button', { name: 'Show bookings' }))
  return user
}

async function cancelFirst(user: ReturnType<typeof userEvent.setup>) {
  const card = await screen.findByRole('listitem', { name: 'Guruvayur' })
  await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
  await user.click(within(card).getByRole('button', { name: 'Yes, cancel' }))
  return card
}

beforeEach(() => {
  vi.mocked(getBookings).mockReset()
  vi.mocked(cancelBooking).mockReset()
})

describe('MyBookingsPage', () => {
  it('validates the mobile number before loading bookings', async () => {
    const user = userEvent.setup()
    renderWithClient(<MyBookingsPage />)
    await user.type(screen.getByLabelText('Mobile number'), '12345')
    await user.click(screen.getByRole('button', { name: 'Show bookings' }))
    expect(await screen.findByText('Enter a 10-digit Indian mobile number')).toBeInTheDocument()
    expect(getBookings).not.toHaveBeenCalled()
  })

  it('lists bookings with temple, IST date, start time, tickets and status', async () => {
    await showBookings([booking({ startTime: '2026-12-25T23:45:00.000Z' })])
    const card = await screen.findByRole('listitem', { name: 'Guruvayur' })
    expect(within(card).getByText('Sat, 26 Dec 2026')).toBeInTheDocument()
    expect(within(card).getByText('05:15 AM IST')).toBeInTheDocument()
    expect(within(card).getByText('2')).toBeInTheDocument()
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
  })

  it('shows the booking as cancelled before the API responds', async () => {
    const pending = deferred<BookingDetails>()
    vi.mocked(cancelBooking).mockReturnValue(pending.promise)
    const user = await showBookings([booking({})])
    const card = await cancelFirst(user)
    expect(within(card).getByText('Cancelled')).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(cancelBooking).toHaveBeenCalledWith('b1')
    vi.mocked(getBookings).mockResolvedValue([booking({ status: 'cancelled' })])
    pending.resolve(booking({ status: 'cancelled' }))
    expect(await within(card).findByText('Cancelled')).toBeInTheDocument()
  })

  it('rolls back to confirmed and shows an error when cancelling fails', async () => {
    const pending = deferred<BookingDetails>()
    vi.mocked(cancelBooking).mockReturnValue(pending.promise)
    const user = await showBookings([booking({})])
    const card = await cancelFirst(user)
    expect(within(card).getByText('Cancelled')).toBeInTheDocument()
    pending.reject(new ApiError('network', 'Network error. Please try again.'))
    expect(await screen.findByText(/Could not cancel the booking/)).toHaveTextContent('Could not cancel the booking: Network error. Please try again.')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not cancel the booking')
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Cancel booking' })).toBeEnabled()
  })

  it('clears a failed cancel error when another number is looked up', async () => {
    vi.mocked(cancelBooking).mockRejectedValue(new ApiError('network', 'Network error. Please try again.'))
    const user = await showBookings([booking({})])
    await cancelFirst(user)
    expect(await screen.findByText(/Could not cancel the booking/)).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Mobile number'))
    await user.type(screen.getByLabelText('Mobile number'), '9123456789')
    await user.click(screen.getByRole('button', { name: 'Show bookings' }))
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it('has no cancel action for a started slot and says why', async () => {
    await showBookings([booking({ startTime: new Date(Date.now() - hour).toISOString() })])
    const card = await screen.findByRole('listitem', { name: 'Guruvayur' })
    expect(within(card).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(within(card).getByText("This slot has already started, so it can't be cancelled.")).toBeInTheDocument()
  })

  it('keeps the booking when the devotee backs out of the confirmation', async () => {
    const user = await showBookings([booking({})])
    const card = await screen.findByRole('listitem', { name: 'Guruvayur' })
    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await user.click(within(card).getByRole('button', { name: 'Keep booking' }))
    expect(cancelBooking).not.toHaveBeenCalled()
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
  })
})
