import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import {
  deleteUser,
  getAdminDashboardMetrics,
  getAllUsers,
  getAuditLogs,
  getSystemSettings,
  suspendUser,
  updateSystemSettings,
  updateUserRole,
} from '../../services/adminService.js'
import { formatDate } from '../../utils/helpers.js'

const tabs = ['Users', 'Audit Logs', 'System Stats', 'Settings']
const roles = ['Student', 'Mentor', 'PlacementOfficer', 'Admin']
const pageSize = 10

function normalizeAction(action) {
  return String(action ?? '').trim().toLowerCase()
}

function normalizeRole(role) {
  return String(role ?? '').trim()
}

function buildActivitySeries(logs, actionSet) {
  const months = new Map()

  logs.forEach((log) => {
    const date = new Date(log.timestamp ?? log.createdAt)
    if (Number.isNaN(date.getTime())) {
      return
    }

    const key = `${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`
    months.set(key, months.get(key) ?? { label: key, value: 0 })
    if (actionSet.has(normalizeAction(log.action))) {
      months.get(key).value += 1
    }
  })

  return Array.from(months.values()).slice(-6)
}

function ChartBars({ data, emptyLabel }) {
  if (!data?.length) {
    return (
      <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
        {emptyLabel}
      </div>
    )
  }

  const maxValue = Math.max(...data.map((item) => Number(item.value) || 0), 1)

  return (
    <div className="grid gap-3">
      {data.map((item) => (
        <div key={item.label} className="grid grid-cols-[90px_1fr_48px] items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{item.label}</p>
          <div className="h-3 rounded-full bg-slate-100">
            <div
              className="h-3 rounded-full bg-slate-950 transition-all"
              style={{ width: `${(Number(item.value) / maxValue) * 100}%` }}
            />
          </div>
          <p className="text-sm font-semibold text-slate-950">{item.value}</p>
        </div>
      ))}
    </div>
  )
}

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState('Users')
  const [users, setUsers] = useState([])
  const [usersPagination, setUsersPagination] = useState({ page: 1, pages: 1, total: 0, hasNext: false, hasPrev: false })
  const [logs, setLogs] = useState([])
  const [logsPagination, setLogsPagination] = useState({ page: 1, pages: 1, total: 0, hasNext: false, hasPrev: false })
  const [settings, setSettings] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [userSearch, setUserSearch] = useState(searchParams.get('userSearch') ?? '')
  const [userRole, setUserRole] = useState(searchParams.get('userRole') ?? '')
  const [userPage, setUserPage] = useState(Number(searchParams.get('userPage') ?? 1))
  const [logUserId, setLogUserId] = useState(searchParams.get('logUserId') ?? '')
  const [logAction, setLogAction] = useState(searchParams.get('logAction') ?? '')
  const [logFrom, setLogFrom] = useState(searchParams.get('logFrom') ?? '')
  const [logTo, setLogTo] = useState(searchParams.get('logTo') ?? '')
  const [logPage, setLogPage] = useState(Number(searchParams.get('logPage') ?? 1))

  const updateParams = (updates) => {
    const nextParams = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        nextParams.delete(key)
      } else {
        nextParams.set(key, String(value))
      }
    })
    setSearchParams(nextParams, { replace: true })
  }

  const scoringWeights = settings?.scoringWeights ?? {}

  const loadMetrics = async () => {
    const response = await getAdminDashboardMetrics()
    setMetrics(response?.data ?? null)
  }

  const loadSettings = async () => {
    const response = await getSystemSettings()
    setSettings(response?.data ?? null)
  }

  const loadUsers = async (page = userPage, search = userSearch, role = userRole) => {
    const response = await getAllUsers({ page, limit: pageSize, search, role })
    setUsers(response?.data ?? [])
    setUsersPagination(
      response?.pagination ?? { page, pages: 1, total: 0, hasNext: false, hasPrev: false },
    )
  }

  const loadLogs = async (page = logPage, filters = {}) => {
    const response = await getAuditLogs({
      page,
      limit: pageSize,
      userId: filters.userId ?? logUserId,
      action: filters.action ?? logAction,
      from: filters.from ?? logFrom,
      to: filters.to ?? logTo,
    })
    setLogs(response?.data ?? [])
    setLogsPagination(
      response?.pagination ?? { page, pages: 1, total: 0, hasNext: false, hasPrev: false },
    )
  }

  const loadAll = async () => {
    setLoading(true)
    setError('')

    try {
      await Promise.all([
        loadMetrics(),
        loadSettings(),
        loadUsers(userPage, userSearch, userRole),
        loadLogs(logPage, {
          userId: logUserId,
          action: logAction,
          from: logFrom,
          to: logTo,
        }),
      ])
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load admin console.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
  }, [])

  useEffect(() => {
    if (loading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadUsers(userPage)
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [userPage, userSearch, userRole])

  useEffect(() => {
    if (loading) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void loadLogs(logPage)
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [logPage, logUserId, logAction, logFrom, logTo])

  useEffect(() => {
    updateParams({
      userPage,
      userSearch,
      userRole,
      logPage,
      logUserId,
      logAction,
      logFrom,
      logTo,
    })
  }, [userPage, userSearch, userRole, logPage, logUserId, logAction, logFrom, logTo])

  const handleRoleChange = async (userId, role) => {
    try {
      await updateUserRole(userId, role)
      toast.success('User role updated.')
      await loadUsers(userPage)
      await loadMetrics()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update role.')
    }
  }

  const handleSuspendToggle = async (userId) => {
    try {
      await suspendUser(userId)
      toast.success('User status updated.')
      await loadUsers(userPage)
      await loadMetrics()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update status.')
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Delete this user?')) {
      return
    }

    try {
      await deleteUser(userId)
      toast.success('User deleted.')
      await loadUsers(userPage)
      await loadMetrics()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to delete user.')
    }
  }

  const handleSettingsSubmit = async (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const nextSettings = {
      scoringWeights: {
        profileCompleteness: Number(formData.get('profileCompleteness') ?? 15),
        coreEligibility: Number(formData.get('coreEligibility') ?? 30),
        evidenceQuality: Number(formData.get('evidenceQuality') ?? 25),
        compatibility: Number(formData.get('compatibility') ?? 20),
        trustRecency: Number(formData.get('trustRecency') ?? 10),
      },
    }

    try {
      const response = await updateSystemSettings(nextSettings)
      setSettings(response?.data ?? nextSettings)
      toast.success('System settings saved.')
      await loadMetrics()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to save settings.')
    }
  }

  const usersGrowth = metrics?.userGrowthChart ?? []
  const activityHeatmap = metrics?.activityHeatmap ?? []
  const quickActions = metrics?.quickAdminActions ?? []
  const skillsAddedSeries = useMemo(
    () => buildActivitySeries(logs, new Set(['skill_created'])),
    [logs],
  )
  const analysesSeries = useMemo(
    () => buildActivitySeries(logs, new Set(['gap_analysis_run', 'gap_analysis_saved'])),
    [logs],
  )

  if (loading) {
    return <Loader label="Loading admin console..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="ADMIN" onRetry={loadAll} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Admin Console</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Admin Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">Manage users, review logs, monitor platform growth, and edit scoring weights.</p>
      </div>

      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-4 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={[
                'rounded-full px-4 py-2 text-sm font-medium transition',
                activeTab === tab ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600',
              ].join(' ')}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'Users' ? (
        <div className="space-y-4 rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="grid gap-3 md:grid-cols-3">
            <input
              value={userSearch}
              onChange={(event) => {
                setUserSearch(event.target.value)
                setUserPage(1)
              }}
              placeholder="Search users..."
              className="rounded-2xl border border-slate-200 px-4 py-3"
            />
            <select
              value={userRole}
              onChange={(event) => {
                setUserRole(event.target.value)
                setUserPage(1)
              }}
              className="rounded-2xl border border-slate-200 px-4 py-3"
            >
              <option value="">All roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <div className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-600">
              {usersPagination.total} users found
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.25em] text-slate-500">
                <tr>
                  <th className="border-b border-slate-200 px-4 py-3">Name</th>
                  <th className="border-b border-slate-200 px-4 py-3">Email</th>
                  <th className="border-b border-slate-200 px-4 py-3">Role</th>
                  <th className="border-b border-slate-200 px-4 py-3">Status</th>
                  <th className="border-b border-slate-200 px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="border-b border-slate-100 px-4 py-3 font-medium text-slate-950">{user.name}</td>
                    <td className="border-b border-slate-100 px-4 py-3">{user.email}</td>
                    <td className="border-b border-slate-100 px-4 py-3">
                      <select
                        value={normalizeRole(user.role)}
                        onChange={(event) => handleRoleChange(user.id, event.target.value)}
                        className="rounded-xl border border-slate-200 px-3 py-2"
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3">{user.status}</td>
                    <td className="border-b border-slate-100 px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="secondary" onClick={() => handleSuspendToggle(user.id)}>
                          {user.status === 'Active' ? 'Suspend' : 'Unsuspend'}
                        </Button>
                        <Button type="button" size="sm" variant="danger" onClick={() => handleDeleteUser(user.id)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={usersPagination.page <= 1}
              onClick={() => setUserPage((value) => Math.max(1, value - 1))}
            >
              Previous
            </Button>
            <span className="text-sm text-slate-600">
              Page {usersPagination.page} of {usersPagination.pages}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={usersPagination.page >= usersPagination.pages}
              onClick={() => setUserPage((value) => Math.min(usersPagination.pages, value + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {activeTab === 'Audit Logs' ? (
        <div className="space-y-4 rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="grid gap-3 md:grid-cols-4">
            <input
              value={logUserId}
              onChange={(event) => {
                setLogUserId(event.target.value)
                setLogPage(1)
              }}
              placeholder="Filter by userId"
              className="rounded-2xl border border-slate-200 px-4 py-3"
            />
            <input
              value={logAction}
              onChange={(event) => {
                setLogAction(event.target.value)
                setLogPage(1)
              }}
              placeholder="Filter by action"
              className="rounded-2xl border border-slate-200 px-4 py-3"
            />
            <input
              value={logFrom}
              onChange={(event) => {
                setLogFrom(event.target.value)
                setLogPage(1)
              }}
              type="date"
              className="rounded-2xl border border-slate-200 px-4 py-3"
            />
            <input
              value={logTo}
              onChange={(event) => {
                setLogTo(event.target.value)
                setLogPage(1)
              }}
              type="date"
              className="rounded-2xl border border-slate-200 px-4 py-3"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-[0.25em] text-slate-500">
                <tr>
                  <th className="border-b border-slate-200 px-4 py-3">Timestamp</th>
                  <th className="border-b border-slate-200 px-4 py-3">User</th>
                  <th className="border-b border-slate-200 px-4 py-3">Action</th>
                  <th className="border-b border-slate-200 px-4 py-3">Entity</th>
                  <th className="border-b border-slate-200 px-4 py-3">Changes</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="border-b border-slate-100 px-4 py-3">{formatDate(log.timestamp)}</td>
                    <td className="border-b border-slate-100 px-4 py-3">
                      {log.userId?.name ?? log.userId?.email ?? log.userId ?? 'System'}
                    </td>
                    <td className="border-b border-slate-100 px-4 py-3">{log.action}</td>
                    <td className="border-b border-slate-100 px-4 py-3">{log.entityType}</td>
                    <td className="border-b border-slate-100 px-4 py-3">
                      <pre className="max-w-[28rem] whitespace-pre-wrap text-xs text-slate-600">
                        {JSON.stringify(log.changes ?? {}, null, 2)}
                      </pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={logsPagination.page <= 1}
              onClick={() => setLogPage((value) => Math.max(1, value - 1))}
            >
              Previous
            </Button>
            <span className="text-sm text-slate-600">
              Page {logsPagination.page} of {logsPagination.pages}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={logsPagination.page >= logsPagination.pages}
              onClick={() => setLogPage((value) => Math.min(logsPagination.pages, value + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {activeTab === 'System Stats' ? (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-4">
            {(metrics?.systemStats ?? []).map((stat) => (
              <div
                key={stat.label}
                className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]"
              >
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="mt-2 text-3xl font-semibold text-slate-950">{stat.value}</p>
                {stat.description ? <p className="mt-2 text-xs text-slate-500">{stat.description}</p> : null}
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <h2 className="text-xl font-semibold text-slate-950">Users growth</h2>
              <div className="mt-5">
                <ChartBars data={usersGrowth} emptyLabel="No user growth data yet." />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <h2 className="text-xl font-semibold text-slate-950">Activity trends</h2>
              <div className="mt-5 space-y-6">
                <div>
                  <p className="text-sm font-medium text-slate-600">Skills added</p>
                  <div className="mt-3">
                    <ChartBars data={skillsAddedSeries} emptyLabel="No skill activity logged yet." />
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-600">Analyses run</p>
                  <div className="mt-3">
                    <ChartBars data={analysesSeries} emptyLabel="No analysis activity logged yet." />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <h2 className="text-xl font-semibold text-slate-950">Activity heatmap</h2>
            <div className="mt-5 space-y-2">
              {(activityHeatmap ?? []).map((day) => (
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
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === 'Settings' ? (
        <form
          onSubmit={handleSettingsSubmit}
          className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]"
        >
          <h2 className="text-2xl font-semibold text-slate-950">Scoring weights</h2>
          <p className="mt-2 text-sm text-slate-600">These values are stored in the database and used by gap analysis scoring.</p>

          <div className="mt-5 grid gap-4 md:grid-cols-5">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Profile completeness</span>
              <input name="profileCompleteness" defaultValue={scoringWeights.profileCompleteness ?? 15} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Core eligibility</span>
              <input name="coreEligibility" defaultValue={scoringWeights.coreEligibility ?? 30} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Evidence quality</span>
              <input name="evidenceQuality" defaultValue={scoringWeights.evidenceQuality ?? 25} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Compatibility</span>
              <input name="compatibility" defaultValue={scoringWeights.compatibility ?? 20} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Trust/recency</span>
              <input name="trustRecency" defaultValue={scoringWeights.trustRecency ?? 10} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="submit">Save settings</Button>
            {quickActions.length > 0 ? (
              quickActions.map((action) => (
                <Button key={action.label} type="button" variant="secondary" onClick={action.onClick ?? (() => toast(action.label))}>
                  {action.label}
                </Button>
              ))
            ) : null}
          </div>
        </form>
      ) : null}
    </section>
  )
}
