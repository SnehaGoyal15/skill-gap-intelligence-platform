import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-lg rounded-[2rem] border border-white/70 bg-white/80 p-8 text-center shadow-[0_30px_80px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
          That route does not exist.
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          Head back to the home screen to continue exploring the starter layout.
        </p>
        <div className="mt-6">
          <Button type="button" onClick={() => navigate('/')}>
            Return home
          </Button>
        </div>
      </div>
    </div>
  )
}
