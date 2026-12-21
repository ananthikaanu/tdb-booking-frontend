type Props = {
  message: string
  onRetry: () => void
}

export function ErrorState({ message, onRetry }: Props) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">
      <span>{message}</span>
      <button type="button" onClick={onRetry} className="rounded bg-red-700 px-3 py-1 text-white hover:bg-red-800">
        Retry
      </button>
    </div>
  )
}
