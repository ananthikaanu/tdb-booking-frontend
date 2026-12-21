import { useTranslation } from 'react-i18next'
import { useTemples } from '../api/queries'
import { istDateOffset } from '../api/time'
import { ErrorState } from './ErrorState'

type Props = {
  templeId: string
  date: string
  onTempleChange: (templeId: string) => void
  onDateChange: (date: string) => void
}

const FIELD = 'rounded border border-gray-300 p-2 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none'

export function TempleDatePicker({ templeId, date, onTempleChange, onDateChange }: Props) {
  const { t } = useTranslation()
  const temples = useTemples()

  if (temples.isPending) return <p role="status">{t('picker.loadingTemples')}</p>
  if (temples.isError) return <ErrorState message={t('picker.templesError')} onRetry={() => temples.refetch()} />

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-1">
        <label htmlFor="temple" className="font-medium">
          {t('picker.temple')}
        </label>
        <select id="temple" value={templeId} onChange={(event) => onTempleChange(event.target.value)} className={FIELD}>
          <option value="">{t('picker.selectTemple')}</option>
          {temples.data.map((temple) => (
            <option key={temple.id} value={temple.id}>
              {temple.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <label htmlFor="date" className="font-medium">
          {t('picker.date')}
        </label>
        <input
          id="date"
          type="date"
          value={date}
          min={istDateOffset(0)}
          max={istDateOffset(6)}
          onChange={(event) => onDateChange(event.target.value)}
          className={FIELD}
        />
      </div>
    </div>
  )
}
