import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BrainCircuit, Compass, ShieldCheck, Sparkles, Target } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/ui/Button.jsx'
import { ROUTES } from '../constants/routes.js'

const steps = [
  {
    title: 'Add Skills',
    description: 'Capture your current skill set, evidence, and confidence level in one place.',
    icon: Sparkles,
  },
  {
    title: 'Select Role',
    description: 'Choose a target role from the catalog to compare against your current profile.',
    icon: Target,
  },
  {
    title: 'Get Roadmap',
    description: 'Receive a personalized roadmap that closes gaps with clear next actions.',
    icon: Compass,
  },
]

const features = [
  {
    title: 'AI-powered analysis',
    description: 'Automatically surfaces gaps, strengths, and the next best learning move.',
    icon: BrainCircuit,
  },
  {
    title: 'Evidence tracking',
    description: 'Store artifacts and proof for every skill claim and progression milestone.',
    icon: ShieldCheck,
  },
  {
    title: 'Role catalog',
    description: 'Browse structured roles so comparisons stay aligned with real expectations.',
    icon: Target,
  },
  {
    title: 'Personalized roadmap',
    description: 'Turn assessment data into an actionable plan with clear milestones.',
    icon: Compass,
  },
]

const trustSignals = [
  { value: '12k+', label: 'skills reviewed' },
  { value: '94%', label: 'users found clear next steps' },
  { value: '4.8/5', label: 'platform satisfaction' },
]

function Reveal({ children, delay = 0, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.55, delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export default function Home() {
  const navigate = useNavigate()

  const handleLogin = () => {
    navigate(ROUTES.LOGIN)
  }

  const handleRegister = () => {
    navigate(ROUTES.REGISTER)
  }

  const handleComingSoon = () => {
    toast('Feature coming soon')
  }

  return (
    <div className="space-y-16 pb-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 px-6 py-14 shadow-[0_30px_80px_rgba(15,23,42,0.08)] backdrop-blur-sm sm:px-10 lg:px-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Reveal className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              Skill intelligence for growth
            </span>

            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Skill Gap Intelligence Platform
              </h1>
              <p className="max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                Understand where you are, choose where you want to go, and receive a roadmap that
                closes the gap with evidence-backed guidance.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={handleLogin}>
                Login
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button type="button" variant="secondary" onClick={handleRegister}>
                Register
              </Button>
              <Button type="button" variant="outline" onClick={handleComingSoon}>
                Learn more
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="grid gap-4 rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-white shadow-[0_30px_80px_rgba(15,23,42,0.26)]">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
                  Platform snapshot
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {trustSignals.map((signal) => (
                    <div key={signal.label} className="rounded-2xl bg-white/5 p-4">
                      <p className="text-2xl font-semibold text-white">{signal.value}</p>
                      <p className="mt-1 text-sm text-slate-300">{signal.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 to-transparent p-5">
                <p className="text-sm uppercase tracking-[0.28em] text-slate-400">
                  Trusted by learners and mentors
                </p>
                <p className="mt-3 text-sm leading-7 text-slate-200">
                  Testimonials placeholder: “A single view of my gaps and next steps made
                  progress feel manageable.”
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="space-y-6">
        <Reveal>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Three steps to a smarter roadmap.
            </h2>
          </div>
        </Reveal>

        <div className="grid gap-5 lg:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon

            return (
              <Reveal key={step.title} delay={index * 0.08}>
                <article className="h-full rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
                  <div className="inline-flex rounded-2xl bg-slate-950 p-3 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-slate-950">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{step.description}</p>
                </article>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section className="space-y-6">
        <Reveal>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
              Features
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Built for guided skill growth.
            </h2>
          </div>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-2">
          {features.map((feature, index) => {
            const Icon = feature.icon

            return (
              <Reveal key={feature.title} delay={index * 0.06}>
                <article className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
                  <div className="inline-flex rounded-2xl bg-slate-950 p-3 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-slate-950">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{feature.description}</p>
                </article>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/70 bg-white/80 px-6 py-10 shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:px-8">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
                Trust signals
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                Clear stats and testimonials build confidence.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                These are placeholder signals for now, ready to be replaced by real evidence,
                user stories, and platform metrics.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {trustSignals.map((signal) => (
                <div key={signal.label} className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4">
                  <p className="text-2xl font-semibold text-slate-950">{signal.value}</p>
                  <p className="mt-1 text-sm text-slate-600">{signal.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
