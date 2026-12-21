import { useState } from 'react'
import { useSlots } from '../api/queries'
import { slotStatus } from '../api/slots'
import { formatIstTime, istDate } from '../api/time'
import type { Booking } from '../api/types'
import { BookingForm } from '../components/BookingForm'
import { ErrorState } from '../components/ErrorState'
import { SlotList } from '../components/SlotList'
import { TempleDatePicker } from '../components/TempleDatePicker'

export function BookingPage() {
  const [templeId, setTempleId] = useState('')
  const [date, setDate] = useState(istDate)
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [lastBooking, setLastBooking] = useState<Booking | null>(null)
  const slots = useSlots(templeId, date)
  const selectedSlot = slots.data?.find((slot) => slot.id === selectedSlotId)

  const changeSelection = (nextTempleId: string, nextDate: string) => {
    setTempleId(nextTempleId)
    setDate(nextDate)
    setSelectedSlotId('')
    setLastBooking(null)
  }

  return (
    <section className="grid gap-6">
      <TempleDatePicker
        templeId={templeId}
        date={date}
        onTempleChange={(next) => changeSelection(next, date)}
        onDateChange={(next) => changeSelection(templeId, next)}
      />

      {!templeId ? (
        <p>Select a temple to see darshan slots.</p>
      ) : slots.isPending ? (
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
    </section>
  )
}
