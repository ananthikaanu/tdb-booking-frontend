import { useState } from 'react'
import { hasStarted } from '../api/slots'
import { formatIstDate, formatIstTime } from '../api/time'
import type { BookingDetails } from '../api/types'

type Props = {
  booking: BookingDetails
  cancelling: boolean
  onCancel: (bookingId: string) => void
}

export function BookingCard({ booking, cancelling, onCancel }: Props) {
  const [confirming, setConfirming] = useState(false)
  const started = hasStarted(booking.startTime)
  const cancelled = booking.status === 'cancelled'
  const headingId = `booking-${booking.id}`

  return (
    <li aria-labelledby={headingId} className="grid gap-2 rounded border border-gray-300 p-3">
      <div className="flex items-start justify-between gap-4">
        <h3 id={headingId} className="font-semibold">
          {booking.templeName}
        </h3>
        <span className={cancelled ? 'text-red-700' : 'text-green-700'}>{cancelled ? 'Cancelled' : 'Confirmed'}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt>Date</dt>
        <dd>{formatIstDate(booking.startTime)}</dd>
        <dt>Start time</dt>
        <dd>{formatIstTime(booking.startTime)} IST</dd>
        <dt>Tickets</dt>
        <dd>{booking.tickets}</dd>
      </dl>
      {!cancelled && started && (
        <p className="text-sm text-gray-700">This slot has already started, so it can't be cancelled.</p>
      )}
      {!cancelled && !started && !confirming && (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={cancelling}
          className="justify-self-start rounded border border-red-700 px-3 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Cancel booking
        </button>
      )}
      {!cancelled && !started && confirming && (
        <div role="group" aria-label="Confirm cancellation" className="flex flex-wrap items-center gap-2">
          <span>Cancel this booking?</span>
          <button
            type="button"
            autoFocus
            onClick={() => {
              setConfirming(false)
              onCancel(booking.id)
            }}
            className="rounded bg-red-700 px-3 py-1 text-white hover:bg-red-800"
          >
            Yes, cancel
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded border border-gray-300 px-3 py-1">
            Keep booking
          </button>
        </div>
      )}
    </li>
  )
}
