import { slotStatus } from '../api/slots'
import { formatIstTime } from '../api/time'
import type { Slot } from '../api/types'

type Props = {
  slots: Slot[]
  selectedSlotId: string
  onSelect: (slotId: string) => void
  now?: Date
}

const STATUS_LABEL = { open: '', full: 'Full', started: 'Started' }

export function SlotList({ slots, selectedSlotId, onSelect, now }: Props) {
  if (slots.length === 0) return <p>No slots available for this date.</p>

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {slots.map((slot) => {
        const status = slotStatus(slot, now)
        const selected = slot.id === selectedSlotId
        return (
          <li key={slot.id}>
            <button
              type="button"
              disabled={status !== 'open'}
              aria-pressed={selected}
              onClick={() => onSelect(slot.id)}
              className={`flex w-full justify-between rounded border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? 'border-blue-600 bg-blue-50' : 'border-gray-300'
              }`}
            >
              <span className="font-medium">{formatIstTime(slot.startTime)} IST</span>
              <span>
                {slot.remaining} of {slot.capacity} left
                {status !== 'open' && ` · ${STATUS_LABEL[status]}`}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
