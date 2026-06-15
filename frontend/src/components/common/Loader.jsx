import { Loader2 } from 'lucide-react'

export default function Loader({ label = 'Loading...', inline = false }) {
  const spinner = <Loader2 className="h-5 w-5 animate-spin text-slate-950" />

  if (inline) {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-slate-600">
        {spinner}
        {label}
      </span>
    )
  }

  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="rounded-3xl border border-white/70 bg-white/80 px-6 py-5 text-center shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
          <Loader2 className="h-6 w-6 animate-spin text-slate-950" />
        </div>
        <p className="mt-4 text-sm font-medium text-slate-600">{label}</p>
      </div>
    </div>
  )
}
