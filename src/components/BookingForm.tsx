import { zodResolver } from '@hookform/resolvers/zod'
import { nanoid } from 'nanoid'
import { useId, useMemo, useRef, type FormEvent } from 'react'
import { useForm, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useCreateBooking } from '../api/queries'
import type { Booking, Slot } from '../api/types'
import { INDIAN_MOBILE } from '../api/validation'
import { translateError } from '../i18n/errors'

type Props = {
  slot: Slot
  onBooked: (booking: Booking) => void
}

const FIELD = 'rounded border border-gray-300 p-2 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none'

function bookingSchema(remaining: number) {
  return z.object({
    name: z.string().trim().min(1, 'validation.nameRequired'),
    phone: z.string().trim().regex(INDIAN_MOBILE, 'validation.phoneInvalid'),
    tickets: z
      .number({ error: 'validation.ticketsRequired' })
      .int('validation.ticketsWhole')
      .min(1, 'validation.ticketsMin')
      .max(remaining, 'validation.ticketsMax'),
  })
}

export function BookingForm({ slot, onBooked }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const schema = useMemo(() => bookingSchema(slot.remaining), [slot.remaining])
  const booking = useCreateBooking()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', phone: '', tickets: 1 } })
  const submitting = useRef(false)
  const attempt = useRef<{ key: string; payload: string } | null>(null)

  const bookSlot = async (values: z.output<typeof schema>) => {
    const request = { slotId: slot.id, ...values }
    const payload = JSON.stringify(request)
    if (attempt.current?.payload !== payload) attempt.current = { key: nanoid(), payload }
    try {
      const created = await booking.mutateAsync({ request, idempotencyKey: attempt.current.key })
      attempt.current = null
      reset()
      onBooked(created)
    } catch {
      return
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    try {
      await handleSubmit(bookSlot)(event)
    } finally {
      submitting.current = false
    }
  }

  const fieldError = (name: string, error?: FieldError) =>
    error && (
      <span id={`${id}-${name}-error`} className="text-sm text-red-700">
        {t(error.message ?? '', { remaining: slot.remaining })}
      </span>
    )

  const describedBy = (name: string, error?: FieldError) => (error ? `${id}-${name}-error` : undefined)

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3">
      <div className="grid gap-1">
        <label htmlFor={`${id}-name`} className="font-medium">
          {t('booking.name')}
        </label>
        <input
          id={`${id}-name`}
          {...register('name')}
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={describedBy('name', errors.name)}
          className={FIELD}
        />
        {fieldError('name', errors.name)}
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-phone`} className="font-medium">
          {t('booking.phone')}
        </label>
        <input
          id={`${id}-phone`}
          {...register('phone')}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={describedBy('phone', errors.phone)}
          className={FIELD}
        />
        {fieldError('phone', errors.phone)}
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-tickets`} className="font-medium">
          {t('booking.tickets')}
        </label>
        <input
          id={`${id}-tickets`}
          {...register('tickets', { valueAsNumber: true })}
          type="number"
          min={1}
          max={slot.remaining}
          aria-invalid={Boolean(errors.tickets)}
          aria-describedby={describedBy('tickets', errors.tickets)}
          className={FIELD}
        />
        {fieldError('tickets', errors.tickets)}
      </div>
      <p role="alert" className="text-red-700 empty:hidden">
        {booking.isError ? translateError(t, booking.error) : ''}
      </p>
      <button
        type="submit"
        disabled={isSubmitting || booking.isPending}
        className="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
      >
        {booking.isPending ? t('booking.submitting') : t('booking.submit')}
      </button>
    </form>
  )
}
