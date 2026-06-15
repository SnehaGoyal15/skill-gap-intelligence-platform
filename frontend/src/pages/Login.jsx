import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Eye, EyeOff } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Loader from '../components/common/Loader.jsx'
import { ROUTES } from '../constants/routes.js'
import { useAuth } from '../hooks/useAuth.js'
import { storePendingLoginEmail } from '../services/authService.js'

export default function Login() {
  const navigate = useNavigate()
  const { login, isAuthenticated, loading: authLoading } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
  })

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(ROUTES.DASHBOARD, { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate])

  const onSubmit = async (values) => {
    try {
      console.log('Login form submit values:', values)
      const response = await login(values.email, values.password)
      console.log('Login API response:', response)
      storePendingLoginEmail(values.email)
      toast.success(response?.message ?? 'OTP sent to your email.')
      console.log('Redirecting to verify login OTP page with email:', values.email)
      navigate(ROUTES.VERIFY_LOGIN_OTP, {
        replace: true,
        state: { email: values.email },
      })
    } catch (error) {
      toast.error(error?.message ?? 'Unable to log in. Please try again.')
    }
  }

  const handleForgotPassword = () => {
    toast('Forgot password flow will be added soon.')
  }

  if (authLoading && !isAuthenticated) {
    return <Loader label="Loading login..." />
  }

  return (
    <section className="grid min-h-[calc(100vh-12rem)] place-items-center py-8">
      <div className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.10)] backdrop-blur-sm sm:p-8">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Welcome back</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Sign in to continue</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Use your account email and password to access the dashboard.
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="Email"
            required
            placeholder="you@example.com"
            register={register}
            name="email"
            validation={{
              required: 'Email is required',
              pattern: {
                value: /^\S+@\S+\.\S+$/,
                message: 'Enter a valid email address',
              },
            }}
            error={errors.email?.message}
            type="email"
            autoComplete="email"
          />

          <div className="space-y-2">
            <div className="relative">
              <Input
                label="Password"
                required
                placeholder="Enter your password"
                register={register}
                name="password"
                validation={{
                  required: 'Password is required',
                  minLength: {
                    value: 6,
                    message: 'Password must be at least 6 characters',
                  },
                }}
                error={errors.password?.message}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="pr-14"
              />

              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 top-[38px] inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-sm font-medium text-slate-600 transition hover:text-slate-950"
            >
              Forgot password?
            </button>
          </div>

          <Button type="submit" loading={isSubmitting} fullWidth>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to={ROUTES.REGISTER} className="font-semibold text-slate-950 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </section>
  )
}
