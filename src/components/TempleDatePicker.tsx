import { useTemples } from '../api/queries'
import { istDateOffset } from '../api/time'
import { ErrorState } from './ErrorState'

type Props = {
  templeId: string
  date: string
  onTempleChange: (templeId: string) => void
  onDateChange: (date: string) => void
}

export function TempleDatePicker({ templeId, date, onTempleChange, onDateChange }: Props) {
  const temples = useTemples()

  if (temples.isPending) return <p role="status">Loading temples…</p>
  if (temples.isError) return <ErrorState message="Could not load temples." onRetry={() => temples.refetch()} />

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1">
        <span className="font-medium">Temple</span>
        <select
          value={templeId}
          onChange={(event) => onTempleChange(event.target.value)}
          className="rounded border border-gray-300 p-2"
        >
          <option value="">Select a temple</option>
          {temples.data.map((temple) => (
            <option key={temple.id} value={temple.id}>
              {temple.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        <span className="font-medium">Date</span>
        <input
          type="date"
          value={date}
          min={istDateOffset(0)}
          max={istDateOffset(6)}
          onChange={(event) => onDateChange(event.target.value)}
          className="rounded border border-gray-300 p-2"
        />
      </label>
    </div>
  )
}
