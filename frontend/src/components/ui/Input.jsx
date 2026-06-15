import { forwardRef } from 'react'

const baseClasses =
  'w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10'

const Input = forwardRef(function Input(
  {
    label,
    error,
    required = false,
    fullWidth = true,
    register,
    name,
    validation,
    className = '',
    id,
    ...props
  },
  ref,
) {
  const inputId = id ?? name
  const registration = register && name ? register(name, validation) : {}

  return (
    <div className={fullWidth ? 'w-full' : ''}>
      {label ? (
        <label htmlFor={inputId} className="mb-2 block text-sm font-medium text-slate-700">
          {label}
          {required ? <span className="ml-1 text-rose-600">*</span> : null}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        className={[baseClasses, error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : '', className].join(' ')}
        {...registration}
        {...props}
      />
      {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}
    </div>
  )
})

export default Input
