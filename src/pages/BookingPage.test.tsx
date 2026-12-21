import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { configureApi, createBooking, getSlots, resetApi } from '../api/mockApi'
import { istDateOffset } from '../api/time'
import { renderWithClient } from '../test/render'
import { BookingPage } from './BookingPage'

async function openSlotWithTenLeft() {
  const user = userEvent.setup()
  renderWithClient(<BookingPage />)
  await user.selectOptions(await screen.findByLabelText('Temple'), 'guruvayur')
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: istDateOffset(1) } })
  await user.click(await screen.findByRole('button', { name: /10 of 50 left/ }))
  return user
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, tickets: string) {
  await user.type(screen.getByLabelText('Name'), 'Anu')
  await user.type(screen.getByLabelText('Phone'), '9876543210')
  await user.clear(screen.getByLabelText('Tickets'))
  await user.type(screen.getByLabelText('Tickets'), tickets)
  await user.click(screen.getByRole('button', { name: 'Book' }))
}

beforeEach(() => {
  resetApi()
  configureApi({ failureRate: 0, minDelay: 0, maxDelay: 0 })
})

describe('BookingPage', () => {
  it('booking 3 tickets in a slot with 10 remaining shows 7 remaining', async () => {
    const user = await openSlotWithTenLeft()
    await fillForm(user, '3')
    expect(await screen.findByText(/Booked 3 tickets/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /7 of 50 left/ })).toBeInTheDocument()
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
})
