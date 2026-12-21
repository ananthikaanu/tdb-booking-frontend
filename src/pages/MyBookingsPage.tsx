import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useBookings, useCancelBooking } from '../api/queries'
import { INDIAN_MOBILE } from '../api/validation'
import { BookingCard } from '../components/BookingCard'
import { ErrorState } from '../components/ErrorState'

const phoneSchema = z.object({
  phone: z.string().trim().regex(INDIAN_MOBILE, 'Enter a 10-digit Indian mobile number'),
})

export function MyBookingsPage() {
  const [phone, setPhone] = useState('')
  const bookings = useBookings(phone)
  const cancel = useCancelBooking(phone)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(phoneSchema), defaultValues: { phone: '' } })

  const showBookings = (values: z.output<typeof phoneSchema>) => {
    cancel.reset()
    setPhone(values.phone)
  }

  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">My bookings</h2>
      <form onSubmit={handleSubmit(showBookings)} noValidate className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1">
          <label htmlFor="lookup-phone" className="font-medium">
            Mobile number
          </label>
          <input
            {...register('phone')}
            id="lookup-phone"
            type="tel"
            inputMode="numeric"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'lookup-phone-error' : undefined}
            className="rounded border border-gray-300 p-2"
          />
          {errors.phone && (
            <span id="lookup-phone-error" className="text-sm text-red-700">
              {errors.phone.message}
            </span>
          )}
        </div>
        <button type="submit" className="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
          Show bookings
        </button>
      </form>
      {cancel.isError && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          Could not cancel the booking: {cancel.error.message} It is still confirmed.
        </p>
      )}
      {bookings.isLoading && <p role="status">Loading bookings…</p>}
      {bookings.isError && <ErrorState message="Could not load your bookings." onRetry={() => bookings.refetch()} />}
      {bookings.data?.length === 0 && <p>No bookings for this number.</p>}
      {bookings.data && bookings.data.length > 0 && (
        <ul className="grid gap-3">
          {bookings.data.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              cancelling={cancel.isPending && cancel.variables === booking.id}
              onCancel={(bookingId) => cancel.mutate(bookingId)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
