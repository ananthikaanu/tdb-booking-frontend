import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Slot } from '../api/types'
import { SlotList } from './SlotList'

const now = new Date('2026-12-21T06:30:00.000Z')

const slot = (id: string, startTime: string, remaining: number): Slot => ({
  id,
  templeId: 'sabarimala',
  date: '2026-12-21',
  startTime,
  capacity: 50,
  remaining,
})

const slots = [
  slot('started', '2026-12-21T03:30:00.000Z', 20),
  slot('full', '2026-12-21T11:30:00.000Z', 0),
  slot('open', '2026-12-21T14:30:00.000Z', 10),
]

describe('SlotList', () => {
  it('shows start time in IST and remaining tickets', () => {
    render(<SlotList slots={slots} selectedSlotId="" onSelect={() => {}} now={now} />)
    expect(screen.getByRole('button', { name: /09:00 AM IST.*20 of 50 left/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /08:00 PM IST.*10 of 50 left/ })).toBeInTheDocument()
  })

  it('does not allow full or started slots to be selected', async () => {
    const onSelect = vi.fn()
    render(<SlotList slots={slots} selectedSlotId="" onSelect={onSelect} now={now} />)
    const started = screen.getByRole('button', { name: /Started/ })
    const full = screen.getByRole('button', { name: /Full/ })
    expect(started).toBeDisabled()
    expect(full).toBeDisabled()
    await userEvent.click(started)
    await userEvent.click(full)
    expect(onSelect).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: /10 of 50 left/ }))
    expect(onSelect).toHaveBeenCalledWith('open')
  })

  it('shows an empty state when there are no slots', () => {
    render(<SlotList slots={[]} selectedSlotId="" onSelect={() => {}} now={now} />)
    expect(screen.getByText('No slots available for this date.')).toBeInTheDocument()
  })
})
