import { zodResolver } from '@hookform/resolvers/zod'
import { nanoid } from 'nanoid'
import { useMemo, useRef, type FormEvent } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreateBooking } from '../api/queries'
import type { Booking, Slot } from '../api/types'
import { INDIAN_MOBILE } from '../api/validation'

type Props = {
  slot: Slot
  onBooked: (booking: Booking) => void
}

function bookingSchema(remaining: number) {
  return z.object({
    name: z.string().trim().min(1, 'Name is required'),
    phone: z.string().trim().regex(INDIAN_MOBILE, 'Enter a 10-digit Indian mobile number'),
    tickets: z
      .number({ error: 'Enter the number of tickets' })
      .int('Tickets must be a whole number')
      .min(1, 'Book at least 1 ticket')
      .max(remaining, `Only ${remaining} tickets left in this slot`),
  })
}

export function BookingForm({ slot, onBooked }: Props) {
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

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3">
      <label className="grid gap-1">
        <span className="font-medium">Name</span>
        <input {...register('name')} aria-invalid={Boolean(errors.name)} className="rounded border border-gray-300 p-2" />
        {errors.name && <span className="text-sm text-red-700">{errors.name.message}</span>}
      </label>
      <label className="grid gap-1">
        <span className="font-medium">Phone</span>
        <input
          {...register('phone')}
          type="tel"
          inputMode="numeric"
          aria-invalid={Boolean(errors.phone)}
          className="rounded border border-gray-300 p-2"
        />
        {errors.phone && <span className="text-sm text-red-700">{errors.phone.message}</span>}
      </label>
      <label className="grid gap-1">
        <span className="font-medium">Tickets</span>
        <input
          {...register('tickets', { valueAsNumber: true })}
          type="number"
          min={1}
          max={slot.remaining}
          aria-invalid={Boolean(errors.tickets)}
          className="rounded border border-gray-300 p-2"
        />
        {errors.tickets && <span className="text-sm text-red-700">{errors.tickets.message}</span>}
      </label>
      {booking.isError && (
        <p role="alert" className="text-red-700">
          {booking.error.message}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting || booking.isPending}
        className="rounded bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-50"
      >
        {booking.isPending ? 'Booking…' : 'Book'}
      </button>
    </form>
  )
}
