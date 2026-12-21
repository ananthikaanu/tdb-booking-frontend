import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSlots } from '../api/queries'
import { slotStatus } from '../api/slots'
import { formatIstDay, formatIstTime } from '../api/time'
import type { Booking } from '../api/types'
import { BookingForm } from '../components/BookingForm'
import { ErrorState } from '../components/ErrorState'
import { SlotList } from '../components/SlotList'
import { TempleDatePicker } from '../components/TempleDatePicker'
import { useLanguage } from '../i18n/useLanguage'
import { useBookingFilters } from './useBookingFilters'

export function BookingPage() {
  const { t } = useTranslation()
  const { templeId, date, setFilters } = useBookingFilters()

  return (
    <section className="grid gap-6">
      <TempleDatePicker
        templeId={templeId}
        date={date}
        onTempleChange={(next) => setFilters(next, date)}
        onDateChange={(next) => setFilters(templeId, next)}
      />
      {templeId ? (
        <SlotBooking key={`${templeId}:${date}`} templeId={templeId} date={date} />
      ) : (
        <p>{t('slots.selectTemple')}</p>
      )}
    </section>
  )
}

function SlotBooking({ templeId, date }: { templeId: string; date: string }) {
  const { t } = useTranslation()
  const language = useLanguage()
  const headingId = useId()
  const successRef = useRef<HTMLParagraphElement>(null)
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [lastBooking, setLastBooking] = useState<Booking | null>(null)
  const slots = useSlots(templeId, date)
  const selectedSlot = slots.data?.find((slot) => slot.id === selectedSlotId)

  useEffect(() => {
    if (lastBooking) successRef.current?.focus()
  }, [lastBooking])

  return (
    <>
      <h2 id={headingId} className="text-lg font-semibold">
        {t('slots.heading', { date: formatIstDay(date, language) })}
      </h2>
      {slots.isPending ? (
        <p role="status">{t('slots.loading')}</p>
      ) : slots.isError ? (
        <ErrorState message={t('slots.error')} onRetry={() => slots.refetch()} />
      ) : (
        <SlotList
          slots={slots.data}
          selectedSlotId={selectedSlotId}
          labelledBy={headingId}
          onSelect={(slotId) => {
            setSelectedSlotId(slotId)
            setLastBooking(null)
          }}
        />
      )}

      <div role="status">
        {lastBooking && (
          <p
            ref={successRef}
            tabIndex={-1}
            className="rounded border border-green-300 bg-green-50 p-3 text-green-800 focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:outline-none"
          >
            {t('booking.success', { count: lastBooking.tickets, id: lastBooking.id })}
          </p>
        )}
      </div>

      {selectedSlot && slotStatus(selectedSlot) === 'open' && (
        <div className="grid gap-3">
          <h2 className="text-lg font-semibold">
            {t('booking.heading', { time: formatIstTime(selectedSlot.startTime, language) })}
          </h2>
          <BookingForm key={selectedSlot.id} slot={selectedSlot} onBooked={setLastBooking} />
        </div>
      )}
    </>
  )
}
