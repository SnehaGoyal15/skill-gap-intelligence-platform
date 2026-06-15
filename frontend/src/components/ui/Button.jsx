import { Loader2 } from 'lucide-react'
import { forwardRef } from 'react'

const variantClasses = {
  primary: 'bg-slate-950 text-white shadow-lg shadow-slate-950/20 hover:bg-slate-800',
  secondary: 'border border-slate-300 bg-white/85 text-slate-900 hover:border-slate-400 hover:bg-white',
  outline: 'border border-slate-300 bg-transparent text-slate-900 hover:bg-slate-100',
  danger: 'bg-rose-600 text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500',
  success: 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500',
}

const sizeClasses = {
  sm: 'px-3 py-2 text-xs',
  md: 'px-5 py-3 text-sm',
  lg: 'px-6 py-3.5 text-base',
}

const Button = forwardRef(function Button(
  {
    as: Component = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    className = '',
    children,
    type = 'button',
    onClick,
    ...props
  },
  ref,
) {
  const isDisabled = disabled || loading

  return (
    <Component
      ref={ref}
      type={Component === 'button' ? type : undefined}
      disabled={Component === 'button' ? isDisabled : undefined}
      aria-disabled={isDisabled}
      onClick={isDisabled ? undefined : onClick}
      className={[
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2',
        variantClasses[variant] ?? variantClasses.primary,
        sizeClasses[size] ?? sizeClasses.md,
        fullWidth ? 'w-full' : '',
        isDisabled ? 'cursor-not-allowed opacity-60 shadow-none hover:translate-y-0' : 'hover:-translate-y-0.5',
        className,
      ].join(' ')}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </Component>
  )
})

export default Button
