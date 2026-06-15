import { AlertTriangle } from 'lucide-react'
import Button from '../ui/Button.jsx'

export default function ErrorMessage({ message, code, onRetry, className = '' }) {
  if (!message) {
    return null
  }

  return (
    <div
      className={[
        'rounded-3xl border border-rose-200 bg-rose-50/90 p-4 text-rose-900 shadow-sm',
        className,
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div className="min-w-0 flex-1">
          {code ? <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose-500">Error {code}</p> : null}
          <p className="mt-1 text-sm leading-6 text-rose-800">{message}</p>
          {onRetry ? (
            <div className="mt-4">
              <Button variant="danger" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
