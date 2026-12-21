import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useBookings, useCancelBooking } from '../api/queries'
import { INDIAN_MOBILE } from '../api/validation'
import { BookingCard } from '../components/BookingCard'
import { ErrorState } from '../components/ErrorState'
import { translateError } from '../i18n/errors'

const phoneSchema = z.object({
  phone: z.string().trim().regex(INDIAN_MOBILE, 'validation.phoneInvalid'),
})

const FOCUS = 'focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:outline-none'

export function MyBookingsPage() {
  const { t } = useTranslation()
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
      <h2 className="text-xl font-semibold">{t('myBookings.heading')}</h2>
      <form onSubmit={handleSubmit(showBookings)} noValidate className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1">
          <label htmlFor="lookup-phone" className="font-medium">
            {t('myBookings.phone')}
          </label>
          <input
            {...register('phone')}
            id="lookup-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'lookup-phone-error' : undefined}
            className={`rounded border border-gray-300 p-2 ${FOCUS}`}
          />
          {errors.phone && (
            <span id="lookup-phone-error" className="text-sm text-red-700">
              {t(errors.phone.message ?? '')}
            </span>
          )}
        </div>
        <button type="submit" className={`rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 ${FOCUS}`}>
          {t('myBookings.show')}
        </button>
      </form>
      <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800 empty:hidden">
        {cancel.isError ? t('myBookings.cancelError', { reason: translateError(t, cancel.error) }) : ''}
      </p>
      <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-green-800 empty:hidden">
        {cancel.isSuccess ? t('myBookings.cancelled') : ''}
      </p>
      {bookings.isLoading && <p>{t('myBookings.loading')}</p>}
      {bookings.isError && <ErrorState message={t('myBookings.error')} onRetry={() => bookings.refetch()} />}
      {bookings.data?.length === 0 && <p>{t('myBookings.empty')}</p>}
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
