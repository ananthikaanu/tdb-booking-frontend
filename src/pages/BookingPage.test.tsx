import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { configureApi, createBooking, getBookings, getSlots, resetApi } from '../api/mockApi'
import { istDate, istDateOffset } from '../api/time'
import type { Slot } from '../api/types'
import { renderWithClient } from '../test/render'
import { BookingPage } from './BookingPage'

vi.mock('../api/mockApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/mockApi')>()
  return { ...actual, getSlots: vi.fn(actual.getSlots), createBooking: vi.fn(actual.createBooking) }
})

const realGetSlots = (await vi.importActual<typeof import('../api/mockApi')>('../api/mockApi')).getSlots

async function openSlotWithTenLeft() {
  const user = userEvent.setup()
  renderWithClient(<BookingPage />)
  await user.selectOptions(await screen.findByLabelText('Temple'), 'guruvayur')
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: istDateOffset(1) } })
  await user.click(await screen.findByRole('button', { name: /10 of 50 left/ }))
  return user
}

async function typeDetails(user: ReturnType<typeof userEvent.setup>, tickets: string) {
  await user.type(screen.getByLabelText('Name'), 'Anu')
  await user.type(screen.getByLabelText('Phone'), '9876543210')
  await user.clear(screen.getByLabelText('Tickets'))
  await user.type(screen.getByLabelText('Tickets'), tickets)
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, tickets: string) {
  await typeDetails(user, tickets)
  await user.click(screen.getByRole('button', { name: 'Book' }))
}

function expectFormValues() {
  expect(screen.getByLabelText('Name')).toHaveValue('Anu')
  expect(screen.getByLabelText('Phone')).toHaveValue('9876543210')
  expect(screen.getByLabelText('Tickets')).toHaveValue(3)
}

beforeEach(() => {
  resetApi()
  vi.mocked(getSlots).mockImplementation(realGetSlots)
  vi.mocked(createBooking).mockClear()
  configureApi({ failureRate: 0, responseLossRate: 0, minDelay: 0, maxDelay: 0 })
})

describe('BookingPage', () => {
  it('booking 3 tickets in a slot with 10 remaining shows 7 remaining', async () => {
    const user = await openSlotWithTenLeft()
    await fillForm(user, '3')
    expect(await screen.findByText(/Booked 3 tickets/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /7 of 50 left/ })).toBeInTheDocument()
  })

  it('creates exactly one booking when Book is double-clicked', async () => {
    const user = await openSlotWithTenLeft()
    await typeDetails(user, '3')
    configureApi({ minDelay: 50, maxDelay: 50 })
    const book = screen.getByRole('button', { name: 'Book' })
    fireEvent.click(book)
    fireEvent.click(book)
    await user.dblClick(book)
    expect(await screen.findByText(/Booked 3 tickets/)).toBeInTheDocument()
    expect(createBooking).toHaveBeenCalledTimes(1)
    expect(await getBookings('9876543210')).toHaveLength(1)
  })

  it('disables Book while the booking is pending', async () => {
    const user = await openSlotWithTenLeft()
    configureApi({ minDelay: 50, maxDelay: 50 })
    await fillForm(user, '3')
    expect(screen.getByRole('button', { name: 'Booking…' })).toBeDisabled()
    expect(await screen.findByText(/Booked 3 tickets/)).toBeInTheDocument()
  })

  it('keeps the typed values after a failed booking and a retry succeeds', async () => {
    const user = await openSlotWithTenLeft()
    configureApi({ failureRate: 1 })
    await fillForm(user, '3')
    expect(await screen.findByText('Network error. Please try again.')).toBeInTheDocument()
    expectFormValues()
    configureApi({ failureRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText(/Booked 3 tickets/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /7 of 50 left/ })).toBeInTheDocument()
  })

  it('does not book twice when retrying after the server applied the booking but the response was lost', async () => {
    const user = await openSlotWithTenLeft()
    configureApi({ responseLossRate: 1 })
    await fillForm(user, '3')
    expect(await screen.findByText('Network error. Please try again.')).toBeInTheDocument()
    expectFormValues()
    configureApi({ responseLossRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText(/Booked 3 tickets/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /7 of 50 left/ })).toBeInTheDocument()
    expect(await getBookings('9876543210')).toHaveLength(1)
    const [first, retry] = vi.mocked(createBooking).mock.calls
    expect(retry[1]).toEqual(first[1])
  })

  it('refreshes remaining tickets when the server rejects a booking', async () => {
    const user = await openSlotWithTenLeft()
    const slot = (await getSlots('guruvayur', istDateOffset(1))).find((item) => item.remaining === 10)!
    await createBooking({ slotId: slot.id, name: 'Other', phone: '9123456780', tickets: 8 })
    await fillForm(user, '3')
    expect(await screen.findByText('Only 2 tickets left in this slot.')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /2 of 50 left/ })).toBeInTheDocument()
  })

  it('does not allow more tickets than remain in the slot', async () => {
    const user = await openSlotWithTenLeft()
    await fillForm(user, '11')
    expect(await screen.findByText('Only 10 tickets left in this slot')).toBeInTheDocument()
    expect(screen.queryByText(/Booked/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /10 of 50 left/ })).toBeInTheDocument()
  })

  it('validates name and phone before sending', async () => {
    const user = await openSlotWithTenLeft()
    await user.type(screen.getByLabelText('Phone'), '12345')
    await user.click(screen.getByRole('button', { name: 'Book' }))
    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Enter a 10-digit Indian mobile number')).toBeInTheDocument()
  })

  it('shows an error with retry when loading fails', async () => {
    configureApi({ failureRate: 1 })
    const user = userEvent.setup()
    renderWithClient(<BookingPage />)
    expect(await screen.findByText('Could not load temples.')).toBeInTheDocument()
    configureApi({ failureRate: 0 })
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByLabelText('Temple')).toBeInTheDocument()
  })

  it('shows a loading state while slots are fetched', async () => {
    const user = userEvent.setup()
    renderWithClient(<BookingPage />)
    configureApi({ minDelay: 50, maxDelay: 50 })
    await user.selectOptions(await screen.findByLabelText('Temple'), 'sabarimala')
    expect(screen.getByText('Loading slots…')).toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /left/ })).not.toHaveLength(0)
  })

  it('opens a shared link with the same temple, date and its slots', async () => {
    const date = istDateOffset(2)
    renderWithClient(<BookingPage />, { route: `/?temple=guruvayur&date=${date}` })
    expect(await screen.findByLabelText('Temple')).toHaveValue('guruvayur')
    expect(screen.getByLabelText('Date')).toHaveValue(date)
    expect(await screen.findByRole('button', { name: /10 of 50 left/ })).toBeInTheDocument()
    expect(getSlots).toHaveBeenCalledWith('guruvayur', date, expect.any(AbortSignal))
  })

  it('ignores an unknown temple and an out-of-range date in the link', async () => {
    renderWithClient(<BookingPage />, { route: `/?temple=unknown&date=${istDateOffset(30)}` })
    expect(await screen.findByLabelText('Temple')).toHaveValue('')
    expect(screen.getByLabelText('Date')).toHaveValue(istDate())
    expect(screen.getByText('Select a temple to see darshan slots.')).toBeInTheDocument()
  })

  it('does not let a slow response for an earlier selection overwrite the current one', async () => {
    const date = istDateOffset(1)
    const pending = new Map<string, (slots: Slot[]) => void>()
    const signals = new Map<string, AbortSignal>()
    vi.mocked(getSlots).mockImplementation((templeId, _date, signal) => {
      signals.set(templeId, signal!)
      return new Promise((resolve) => pending.set(templeId, resolve))
    })
    const slot = (templeId: string, remaining: number): Slot => ({
      id: `${templeId}-slot`,
      templeId,
      date,
      startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      capacity: 50,
      remaining,
    })
    const user = userEvent.setup()
    renderWithClient(<BookingPage />, { route: `/?temple=sabarimala&date=${date}` })
    await waitFor(() => expect(pending.has('sabarimala')).toBe(true))
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    await waitFor(() => expect(pending.has('guruvayur')).toBe(true))

    act(() => pending.get('guruvayur')!([slot('guruvayur', 44)]))
    expect(await screen.findByRole('button', { name: /44 of 50 left/ })).toBeInTheDocument()
    act(() => pending.get('sabarimala')!([slot('sabarimala', 33)]))

    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(screen.getByRole('button', { name: /44 of 50 left/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /33 of 50 left/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Temple')).toHaveValue('guruvayur')
    expect(signals.get('sabarimala')!.aborted).toBe(true)
  })

  it('returns to the previous selection on browser back', async () => {
    const user = userEvent.setup()
    const { router } = renderWithClient(<BookingPage />)
    await user.selectOptions(await screen.findByLabelText('Temple'), 'sabarimala')
    await user.selectOptions(screen.getByLabelText('Temple'), 'guruvayur')
    expect(router.state.location.search).toContain('temple=guruvayur')

    await act(() => router.navigate(-1))
    expect(screen.getByLabelText('Temple')).toHaveValue('sabarimala')
    expect(router.state.location.search).toContain('temple=sabarimala')
  })

  it('does not push a history entry when the date input is cleared', async () => {
    const date = istDateOffset(1)
    const { router } = renderWithClient(<BookingPage />, { route: `/?temple=sabarimala&date=${date}` })
    fireEvent.change(await screen.findByLabelText('Date'), { target: { value: '' } })
    expect(router.state.historyAction).toBe('POP')
    expect(router.state.location.search).toBe(`?temple=sabarimala&date=${date}`)
  })
})
