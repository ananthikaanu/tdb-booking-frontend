import { useState } from 'react'
import { useSlots } from '../api/queries'
import { slotStatus } from '../api/slots'
import { formatIstTime } from '../api/time'
import type { Booking } from '../api/types'
import { BookingForm } from '../components/BookingForm'
import { ErrorState } from '../components/ErrorState'
import { SlotList } from '../components/SlotList'
import { TempleDatePicker } from '../components/TempleDatePicker'
import { useBookingFilters } from './useBookingFilters'

export function BookingPage() {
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
        <p>Select a temple to see darshan slots.</p>
      )}
    </section>
  )
}

function SlotBooking({ templeId, date }: { templeId: string; date: string }) {
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [lastBooking, setLastBooking] = useState<Booking | null>(null)
  const slots = useSlots(templeId, date)
  const selectedSlot = slots.data?.find((slot) => slot.id === selectedSlotId)

  return (
    <>
      {slots.isPending ? (
        <p role="status">Loading slots…</p>
      ) : slots.isError ? (
        <ErrorState message="Could not load slots." onRetry={() => slots.refetch()} />
      ) : (
        <SlotList
          slots={slots.data}
          selectedSlotId={selectedSlotId}
          onSelect={(slotId) => {
            setSelectedSlotId(slotId)
            setLastBooking(null)
          }}
        />
      )}

      {lastBooking && (
        <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-green-800">
          Booked {lastBooking.tickets} tickets. Booking ID: {lastBooking.id}
        </p>
      )}

      {selectedSlot && slotStatus(selectedSlot) === 'open' && (
        <div className="grid gap-3">
          <h2 className="text-lg font-semibold">Book the {formatIstTime(selectedSlot.startTime)} IST slot</h2>
          <BookingForm key={selectedSlot.id} slot={selectedSlot} onBooked={setLastBooking} />
        </div>
      )}
    </>
  )
}
