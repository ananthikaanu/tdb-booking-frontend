import { useTranslation } from 'react-i18next'
import { slotStatus } from '../api/slots'
import { formatIstTime } from '../api/time'
import type { Slot } from '../api/types'
import { useLanguage } from '../i18n/useLanguage'

type Props = {
  slots: Slot[]
  selectedSlotId: string
  onSelect: (slotId: string) => void
  labelledBy?: string
  now?: Date
}

export function SlotList({ slots, selectedSlotId, onSelect, labelledBy, now }: Props) {
  const { t } = useTranslation()
  const language = useLanguage()

  if (slots.length === 0) return <p>{t('slots.empty')}</p>

  return (
    <ul aria-labelledby={labelledBy} className="grid gap-2 sm:grid-cols-2">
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
              className={`flex w-full justify-between rounded border p-3 text-left focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? 'border-blue-600 bg-blue-50' : 'border-gray-300'
              }`}
            >
              <span className="font-medium">{t('slots.time', { time: formatIstTime(slot.startTime, language) })}</span>
              <span>
                {t('slots.remaining', { remaining: slot.remaining, capacity: slot.capacity })}
                {status !== 'open' && ` · ${t(`slots.${status}`)}`}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
