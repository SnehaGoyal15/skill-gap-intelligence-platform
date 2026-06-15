import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Loader from '../components/common/Loader.jsx'
import { ROUTES } from '../constants/routes.js'
import { useAuth } from '../hooks/useAuth.js'
import { getPendingRegisterEmail, storePendingRegisterEmail } from '../services/authService.js'

export default function VerifyRegisterOtp() {
  const navigate = useNavigate()
  const location = useLocation()
  const { verifyRegisterOtp, isAuthenticated, loading: authLoading } = useAuth()
  const [email, setEmail] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm({
    defaultValues: {
      email: '',
      otp: '',
    },
  })

  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      navigate(ROUTES.DASHBOARD, { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate])

  useEffect(() => {
    const pendingEmail = location.state?.email ?? getPendingRegisterEmail()

    if (pendingEmail) {
      setEmail(pendingEmail)
      setValue('email', pendingEmail)
      storePendingRegisterEmail(pendingEmail)
    }
  }, [location.state, setValue])

  const onSubmit = async (values) => {
    try {
      const response = await verifyRegisterOtp(values.email, values.otp)
      toast.success(response?.message ?? 'Email verified successfully.')
      navigate(ROUTES.DASHBOARD, { replace: true })
    } catch (error) {
      toast.error(error?.message ?? 'Unable to verify OTP. Please try again.')
    }
  }

  if (authLoading && !isAuthenticated) {
    return <Loader label="Verifying registration..." />
  }

  return (
    <section className="grid min-h-[calc(100vh-12rem)] place-items-center py-8">
      <div className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.10)] backdrop-blur-sm sm:p-8">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">One more step</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Verify your email OTP</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Enter the one-time password we sent to {email || 'your email'}.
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

          <Input
            label="OTP"
            required
            placeholder="Enter 6-digit OTP"
            register={register}
            name="otp"
            validation={{
              required: 'OTP is required',
              minLength: {
                value: 4,
                message: 'Enter a valid OTP',
              },
            }}
            error={errors.otp?.message}
            inputMode="numeric"
            autoComplete="one-time-code"
          />

          <Button type="submit" loading={isSubmitting} fullWidth>
            Verify OTP
          </Button>
        </form>
      </div>
    </section>
  )
}
