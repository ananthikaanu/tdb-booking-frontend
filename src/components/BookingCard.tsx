import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { hasStarted } from '../api/slots'
import { formatIstDate, formatIstTime } from '../api/time'
import type { BookingDetails } from '../api/types'
import { useLanguage } from '../i18n/useLanguage'

type Props = {
  booking: BookingDetails
  cancelling: boolean
  onCancel: (bookingId: string) => void
}

const FOCUS = 'focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:outline-none'

export function BookingCard({ booking, cancelling, onCancel }: Props) {
  const { t } = useTranslation()
  const language = useLanguage()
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
        <span className={cancelled ? 'text-red-700' : 'text-green-700'}>
          {cancelled ? t('bookingCard.cancelled') : t('bookingCard.confirmed')}
        </span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt>{t('bookingCard.date')}</dt>
        <dd>{formatIstDate(booking.startTime, language)}</dd>
        <dt>{t('bookingCard.startTime')}</dt>
        <dd>{t('slots.time', { time: formatIstTime(booking.startTime, language) })}</dd>
        <dt>{t('bookingCard.tickets')}</dt>
        <dd>{booking.tickets}</dd>
      </dl>
      {!cancelled && started && <p className="text-sm text-gray-700">{t('bookingCard.started')}</p>}
      {!cancelled && !started && !confirming && (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={cancelling}
          className={`justify-self-start rounded border border-red-700 px-3 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50 ${FOCUS}`}
        >
          {t('bookingCard.cancel')}
        </button>
      )}
      {!cancelled && !started && confirming && (
        <div role="group" aria-label={t('bookingCard.confirmLabel')} className="flex flex-wrap items-center gap-2">
          <span>{t('bookingCard.confirmQuestion')}</span>
          <button
            type="button"
            autoFocus
            onClick={() => {
              setConfirming(false)
              onCancel(booking.id)
            }}
            className={`rounded bg-red-700 px-3 py-1 text-white hover:bg-red-800 ${FOCUS}`}
          >
            {t('bookingCard.confirm')}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={`rounded border border-gray-300 px-3 py-1 ${FOCUS}`}>
            {t('bookingCard.keep')}
          </button>
        </div>
      )}
    </li>
  )
}
