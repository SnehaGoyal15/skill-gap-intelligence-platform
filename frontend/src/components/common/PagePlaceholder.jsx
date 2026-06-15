export default function PagePlaceholder({ title, description }) {
  return (
    <section className="grid min-h-[60vh] place-items-center">
      <div className="max-w-2xl rounded-[2rem] border border-white/70 bg-white/80 p-8 text-center shadow-[0_30px_80px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Page</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{title}</h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">{description}</p>
      </div>
    </section>
  )
}
