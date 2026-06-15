import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import toast from 'react-hot-toast'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import Loader from '../components/common/Loader.jsx'
import { ROUTES } from '../constants/routes.js'
import { useAuth } from '../hooks/useAuth.js'
import { storePendingRegisterEmail } from '../services/authService.js'

const roleOptions = ['Student', 'Mentor', 'PlacementOfficer', 'Admin']

export default function Register() {
  const navigate = useNavigate()
  const { register: registerUser, isAuthenticated, loading: authLoading } = useAuth()

  const {
    register,
    handleSubmit,
    control,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: '',
      enrollmentId: '',
      department: '',
    },
  })

  const selectedRole = useWatch({ control, name: 'role' })

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(ROUTES.DASHBOARD, { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate])

  const onSubmit = async (values) => {
    try {
      const payload = {
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        role: values.role,
        ...(values.role === 'Student'
          ? {
              enrollmentId: values.enrollmentId,
              department: values.department,
            }
          : {}),
      }

      const response = await registerUser(payload)
      const nextEmail = response?.data?.email ?? values.email
      storePendingRegisterEmail(nextEmail)
      toast.success(response?.message ?? 'Registration successful. Please verify your OTP.')
      navigate(ROUTES.VERIFY_REGISTER_OTP, {
        replace: true,
        state: { email: nextEmail },
      })
    } catch (error) {
      toast.error(error?.message ?? 'Unable to register. Please try again.')
    }
  }

  if (authLoading && !isAuthenticated) {
    return <Loader label="Loading registration..." />
  }

  return (
    <section className="grid min-h-[calc(100vh-12rem)] place-items-center py-8">
      <div className="w-full max-w-xl rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.10)] backdrop-blur-sm sm:p-8">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Create account</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Register for SGIP</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Fill in your details to create a new platform account.
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="Full Name"
            required
            placeholder="Your full name"
            register={register}
            name="fullName"
            validation={{
              required: 'Full name is required',
              minLength: {
                value: 2,
                message: 'Full name must be at least 2 characters',
              },
            }}
            error={errors.fullName?.message}
            autoComplete="name"
          />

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
            label="Password"
            required
            placeholder="Create a password"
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
            type="password"
            autoComplete="new-password"
          />

          <Input
            label="Confirm Password"
            required
            placeholder="Confirm your password"
            register={register}
            name="confirmPassword"
            validation={{
              required: 'Please confirm your password',
              validate: (value) => value === getValues('password') || 'Passwords do not match',
            }}
            error={errors.confirmPassword?.message}
            type="password"
            autoComplete="new-password"
          />

          <div className="w-full">
            <label htmlFor="role" className="mb-2 block text-sm font-medium text-slate-700">
              Role <span className="ml-1 text-rose-600">*</span>
            </label>
            <select
              id="role"
              className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
              {...register('role', { required: 'Role is required' })}
              defaultValue=""
            >
              <option value="" disabled>
                Select a role
              </option>
              {roleOptions.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            {errors.role ? <p className="mt-2 text-sm text-rose-600">{errors.role.message}</p> : null}
          </div>

          {selectedRole === 'Student' ? (
            <>
              <Input
                label="Enrollment ID"
                required
                placeholder="Enter enrollment ID"
                register={register}
                name="enrollmentId"
                validation={{
                  required: 'Enrollment ID is required for students',
                }}
                error={errors.enrollmentId?.message}
              />

              <Input
                label="Department"
                required
                placeholder="Enter department"
                register={register}
                name="department"
                validation={{
                  required: 'Department is required for students',
                }}
                error={errors.department?.message}
              />
            </>
          ) : null}

          <Button type="submit" loading={isSubmitting} fullWidth>
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="font-semibold text-slate-950 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </section>
  )
}
