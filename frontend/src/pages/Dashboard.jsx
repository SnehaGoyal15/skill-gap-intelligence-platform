import { Component, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, formatDistanceToNow } from 'date-fns'
import { motion } from 'framer-motion'
import {
  BarChart3,
  CircleGauge,
  Download,
  LayoutDashboard,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/ui/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import { ROUTES } from '../constants/routes.js'
import { useAuth } from '../hooks/useAuth.js'
import {
  exportReportsCsv,
  exportReportsPdf,
  getAdminDashboard,
  getMentorDashboard,
  getPlacementDashboard,
  getStudentDashboard,
} from '../services/dashboardService.js'

function normalizeRole(user) {
  return String(user?.role ?? user?.userType ?? 'student').trim().toLowerCase()
}

function roleLabel(role) {
  const labels = {
    student: 'Student',
    mentor: 'Mentor',
    admin: 'Admin',
    placementofficer: 'Placement Officer',
    placement_officer: 'Placement Officer',
  }

  return labels[role] ?? 'Student'
}

function DashboardCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className="inline-flex rounded-2xl bg-slate-950 p-3 text-white">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {description ? <p className="mt-4 text-sm leading-6 text-slate-600">{description}</p> : null}
    </div>
  )
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
      <p className="text-lg font-semibold text-slate-950">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  )
}

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{title}</h2>
      {description ? <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{description}</p> : null}
    </div>
  )
}

function CircularProgress({ value }) {
  const radius = 54
  const strokeWidth = 10
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (value / 100) * circumference

  return (
    <div className="relative flex items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200"
          fill="none"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-950 transition-all duration-700"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-semibold text-slate-950">{value}%</p>
        <p className="mt-1 text-xs font-medium uppercase tracking-[0.25em] text-slate-500">Readiness</p>
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="h-4 w-32 animate-pulse rounded-full bg-slate-200" />
        <div className="mt-4 h-10 w-2/3 animate-pulse rounded-2xl bg-slate-200" />
        <div className="mt-3 h-4 w-1/2 animate-pulse rounded-full bg-slate-200" />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-[1.5rem] border border-white/70 bg-white/80 shadow-[0_20px_60px_rgba(15,23,42,0.08)]"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-[1.75rem] border border-white/70 bg-white/80 shadow-[0_20px_60px_rgba(15,23,42,0.08)]" />
        <div className="h-80 animate-pulse rounded-[1.75rem] border border-white/70 bg-white/80 shadow-[0_20px_60px_rgba(15,23,42,0.08)]" />
      </div>
    </div>
  )
}

class DashboardErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="py-8">
          <ErrorMessage
            message={this.state.error?.message ?? 'Something went wrong while rendering the dashboard.'}
            code="DASHBOARD_RENDER"
            onRetry={() => window.location.reload()}
          />
        </div>
      )
    }

    return this.props.children
  }
}

function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

function DashboardContent() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const role = normalizeRole(user)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const title = useMemo(() => `Welcome back, ${user?.name ?? user?.fullName ?? 'there'}.`, [user])

  const fetchDashboard = async () => {
    setLoading(true)
    setError('')

    try {
      const loaders = {
        student: getStudentDashboard,
        mentor: getMentorDashboard,
        admin: getAdminDashboard,
        placementofficer: getPlacementDashboard,
        placement_officer: getPlacementDashboard,
      }

      const response = await (loaders[role] ?? getStudentDashboard)()
      setData(response?.data ?? null)
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        await fetchDashboard()
      } finally {
        if (!active) {
          return
        }
      }
    }

    void load()

    const refresh = window.setInterval(() => {
      void fetchDashboard()
    }, 60000)

    return () => {
      active = false
      window.clearInterval(refresh)
    }
  }, [role])

  const commonHeader = (
    <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
            <LayoutDashboard className="h-4 w-4 text-slate-900" />
            {roleLabel(role)} dashboard
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-600">
            Live dashboard data from the backend keeps every role focused on the right actions.
          </p>
        </div>
        <div className="inline-flex items-center gap-3 rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600">
          <Shield className="h-4 w-4 text-slate-500" />
          Authenticated as {roleLabel(role)}
        </div>
      </div>
    </section>
  )

  if (loading) {
    return <DashboardSkeleton />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="DASHBOARD" onRetry={fetchDashboard} />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="py-8">
        <EmptyState
          title="No dashboard data yet"
          description="The backend responded without data. Try refreshing after the APIs are connected."
        />
      </div>
    )
  }

  const handleExportCsv = async () => {
    try {
      const response = await exportReportsCsv()
      downloadBlob(response.data, 'placement-report.csv')
      toast.success('CSV report downloaded.')
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to export CSV report.')
    }
  }

  const handleExportPdf = async () => {
    try {
      const response = await exportReportsPdf()
      downloadBlob(response.data, 'placement-report.pdf')
      toast.success('PDF report downloaded.')
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to export PDF report.')
    }
  }

  const renderStudent = () => {
    const recentGapAnalyses = data.recentGapAnalyses ?? []
    const pendingVerifications = Number(data.pendingSkillVerificationsCount ?? 0)
    const recentActivity = data.recentActivity ?? []
    const readiness = Number(data.roleReadinessScore ?? 0)

    return (
      <div className="space-y-8">
        {commonHeader}

        <section className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">Role readiness score</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">Latest gap analysis match</h2>
              </div>
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CircleGauge className="mr-2 h-4 w-4" />
                Live
              </span>
            </div>

            <div className="mt-8 grid place-items-center">
              <CircularProgress value={readiness} />
            </div>

            <div className="mt-6 rounded-3xl bg-slate-50 p-4 text-sm text-slate-600">
              Evidence coverage: <span className="font-semibold text-slate-950">{data.evidenceCoveragePercentage ?? 0}%</span>
            </div>
          </div>

          <div className="grid gap-5">
            <div className="flex items-center justify-between rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <div>
                <p className="text-sm font-medium text-slate-500">Pending skill verifications</p>
                <p className="mt-2 text-3xl font-semibold text-slate-950">{pendingVerifications}</p>
              </div>
              <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                Needs review
              </span>
            </div>

            <div className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <p className="text-sm font-medium text-slate-500">Quick actions</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button type="button" size="sm" onClick={() => navigate(ROUTES.SKILLS)}>
                  Add Skill
                </Button>
                <Button type="button" size="sm" variant="secondary" onClick={() => navigate(ROUTES.GAP_ANALYSIS)}>
                  Run Analysis
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => navigate(ROUTES.ROADMAP)}>
                  View Roadmap
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Recent analysis"
              title="Latest gap analysis results"
              description="The backend returns the last three analyses for this student."
            />

            <div className="mt-6 space-y-4">
              {recentGapAnalyses.length > 0 ? (
                recentGapAnalyses.map((item) => (
                  <div key={item.id ?? item.title} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-950">{item.title}</p>
                        <p className="mt-1 text-sm text-slate-600">{item.summary}</p>
                      </div>
                      <span className="text-sm font-semibold text-slate-900">{item.score ?? '--'}%</span>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      {item.createdAt ? formatDistanceToNow(new Date(item.createdAt), { addSuffix: true }) : 'Recently'}
                    </p>
                  </div>
                ))
              ) : (
                <EmptyState title="No recent gap analyses" description="Run your first analysis to populate this section." />
              )}
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Activity"
              title="Recent activity feed"
              description="Skill additions, analysis runs, and roadmap updates pulled from audit logs."
            />

            <div className="mt-6 space-y-4">
              {recentActivity.length > 0 ? (
                recentActivity.map((activity) => (
                  <div key={activity.id ?? activity.label} className="flex items-start gap-3 rounded-3xl bg-slate-50 p-4">
                    <span className="mt-1 inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-950 text-white">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-950">{activity.label}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {activity.timestamp
                          ? formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })
                          : 'Just now'}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No activity yet" description="Your recent actions will appear here automatically." />
              )}
            </div>
          </div>
        </section>
      </div>
    )
  }

  const renderMentor = () => {
    const pendingVerifications = data.pendingSkillVerifications ?? []
    const assignedStudents = Number(data.assignedStudentsCount ?? 0)
    const reviews = data.recentReviews ?? []

    return (
      <div className="space-y-8">
        {commonHeader}

        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Verifications"
              title="Pending skill verifications"
              description="Review submitted evidence and confirm student progress."
            />

            <div className="mt-6 space-y-4">
              {pendingVerifications.length > 0 ? (
                pendingVerifications.map((verification) => (
                  <div
                    key={verification.id ?? `${verification.studentName}-${verification.skillName}`}
                    className="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-950">{verification.studentName}</p>
                        <p className="mt-1 text-sm text-slate-600">{verification.skillName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {verification.proficiencyLevel} • {verification.verificationStatus}
                        </p>
                      </div>
                      <p className="text-sm text-slate-500">
                        {verification.submittedAt ? format(new Date(verification.submittedAt), 'dd MMM yyyy') : 'Pending'}
                      </p>
                    </div>
                    {verification.fileUrl ? (
                      <a
                        href={verification.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex text-sm font-medium text-slate-900 underline decoration-slate-300 underline-offset-4"
                      >
                        View evidence file
                      </a>
                    ) : null}
                  </div>
                ))
              ) : (
                <EmptyState title="No verifications waiting" description="Student submissions will appear here." />
              )}
            </div>
          </div>

          <div className="grid gap-5">
            <DashboardCard
              title="Students assigned"
              value={assignedStudents}
              description="Current mentor workload and assignment coverage."
              icon={Users}
            />

            <DashboardCard
              title="Verification completion"
              value={`${Number(data.verificationCompletionRate ?? 0)}%`}
              description="Verified and rejected skills compared with all submitted evidence."
              icon={CircleGauge}
            />

            <div className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <SectionTitle
                eyebrow="Reviews"
                title="Recent reviews summary"
                description="The last five mentor decisions and comments."
              />
              <div className="mt-5 space-y-3">
                {reviews.length > 0 ? (
                  reviews.map((review) => (
                    <div key={review.id ?? review.title} className="rounded-2xl bg-slate-50 p-4">
                      <p className="font-medium text-slate-950">{review.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{review.summary}</p>
                      <p className="mt-2 text-xs text-slate-500">
                        {review.reviewedAt ? formatDistanceToNow(new Date(review.reviewedAt), { addSuffix: true }) : 'Recently'}
                      </p>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No review summaries yet" description="Recent mentor reviews will appear here." />
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    )
  }

  const renderPlacementOfficer = () => {
    const stats = data.placementStatistics ?? []
    const chartData = data.studentProgressChart ?? []
    const departmentRates = data.departmentPlacementRates ?? []

    return (
      <div className="space-y-8">
        {commonHeader}

        <section className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button type="button" variant="outline" onClick={handleExportPdf}>
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          {stats.length > 0 ? (
            stats.map((stat) => (
              <DashboardCard
                key={stat.label}
                title={stat.label}
                value={stat.value}
                description={stat.description}
                icon={TrendingUp}
              />
            ))
          ) : (
            <div className="md:col-span-3">
              <EmptyState title="No placement statistics" description="Placement metrics will appear once the backend responds." />
            </div>
          )}
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center justify-between gap-4">
              <SectionTitle
                eyebrow="Student progress"
                title="Monthly placement progress"
                description="Backend-derived monthly chart data for placement-ready students."
              />
              <BarChart3 className="hidden h-8 w-8 text-slate-400 md:block" />
            </div>

            <div className="mt-6 grid h-72 place-items-center rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6">
              {chartData.length > 0 ? (
                <div className="flex h-full w-full items-end gap-3">
                  {chartData.map((item) => (
                    <div key={item.label} className="flex flex-1 flex-col items-center gap-3">
                      <div className="flex h-full w-full items-end">
                        <div
                          className="mx-auto w-full rounded-t-3xl bg-slate-950"
                          style={{ height: `${Math.max(Number(item.value) || 0, 10)}%` }}
                        />
                      </div>
                      <p className="text-xs font-medium text-slate-600">{item.label}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No chart data" description="Progress chart data will appear here once available." />
              )}
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Departments"
              title="Placement rates by department"
              description="A quick summary of placement performance across departments."
            />
            <div className="mt-6 space-y-3">
              {departmentRates.length > 0 ? (
                departmentRates.map((item) => (
                  <div key={item.department} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-950">{item.department}</p>
                      <p className="text-sm font-semibold text-slate-900">{item.placementRate}%</p>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.placed} placed out of {item.total}
                    </p>
                  </div>
                ))
              ) : (
                <EmptyState title="No department data" description="Department placement rates will be populated from the backend." />
              )}
            </div>
          </div>
        </section>
      </div>
    )
  }

  const renderAdmin = () => {
    const stats = data.systemStats ?? []
    const actions = data.quickAdminActions ?? []
    const growth = data.userGrowthChart ?? []
    const heatmap = data.activityHeatmap ?? []

    return (
      <div className="space-y-8">
        {commonHeader}

        <section className="grid gap-5 md:grid-cols-4">
          {stats.length > 0 ? (
            stats.map((stat) => (
              <DashboardCard
                key={stat.label}
                title={stat.label}
                value={stat.value}
                description={stat.description}
                icon={Shield}
              />
            ))
          ) : (
            <div className="md:col-span-4">
              <EmptyState title="No system stats" description="The admin dashboard will populate once backend data is available." />
            </div>
          )}
        </section>

        <section className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button type="button" variant="outline" onClick={handleExportPdf}>
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Growth"
              title="User growth chart"
              description="Monthly user registrations derived from the backend."
            />
            <div className="mt-6 grid h-72 place-items-center rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-6">
              {growth.length > 0 ? (
                <div className="flex h-full w-full items-end gap-3">
                  {growth.map((item) => (
                    <div key={item.label} className="flex flex-1 flex-col items-center gap-3">
                      <div className="flex h-full w-full items-end">
                        <div className="mx-auto w-full rounded-t-3xl bg-slate-950" style={{ height: `${Math.max(Number(item.value) || 0, 10)}%` }} />
                      </div>
                      <p className="text-xs font-medium text-slate-600">{item.label}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No user growth data" description="User growth bars will appear here once the backend is connected." />
              )}
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Activity"
              title="Activity heatmap"
              description="A compact view of when platform events happen most often."
            />
            <div className="mt-6 space-y-2">
              {heatmap.length > 0 ? (
                heatmap.map((day) => (
                  <div key={day.day} className="grid grid-cols-[72px_1fr] items-center gap-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">{day.day}</p>
                    <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
                      {day.hours.map((hour) => (
                        <span
                          key={`${day.day}-${hour.hour}`}
                          title={`${day.day} ${hour.hour}:00 - ${hour.count} events`}
                          className="h-2 rounded-full"
                          style={{
                            backgroundColor: `rgba(15, 23, 42, ${Math.min(0.08 + hour.count * 0.14, 1)})`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No activity heatmap yet" description="Audit log activity will show here once events are recorded." />
              )}
            </div>
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <SectionTitle
            eyebrow="Actions"
            title="Quick admin actions"
            description="Common tasks for managing the platform."
          />

          <div className="mt-6 flex flex-wrap gap-3">
            {actions.length > 0 ? (
              actions.map((action) => (
                <Button key={action.label} type="button" variant="secondary" onClick={action.onClick ?? (() => toast(action.label))}>
                  {action.label}
                </Button>
              ))
            ) : (
              <EmptyState title="No quick actions" description="Backend-driven admin actions will appear here." />
            )}
          </div>
        </section>
      </div>
    )
  }

  const views = {
    student: renderStudent,
    mentor: renderMentor,
    admin: renderAdmin,
    placementofficer: renderPlacementOfficer,
    placement_officer: renderPlacementOfficer,
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      {(views[role] ?? renderStudent)()}
    </motion.div>
  )
}

export default function Dashboard() {
  return (
    <DashboardErrorBoundary>
      <DashboardContent />
    </DashboardErrorBoundary>
  )
}
