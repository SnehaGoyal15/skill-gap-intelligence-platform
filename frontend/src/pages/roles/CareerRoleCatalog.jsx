import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { ROUTES } from '../../constants/routes.js'
import { getAllRoles } from '../../services/roleService.js'

const departmentOptions = ['All', 'Engineering', 'Product', 'Design', 'Academics']
const sortOptions = [
  { label: 'Title A-Z', value: 'title' },
  { label: 'Title Z-A', value: '-title' },
  { label: 'Experience: Low to High', value: 'experienceYears' },
  { label: 'Experience: High to Low', value: '-experienceYears' },
]

function getSkillLabel(skill) {
  return skill.skillName ?? skill.name ?? ''
}

function getLevelLabel(skill) {
  return skill.minLevel ?? skill.minimumLevel ?? ''
}

export default function CareerRoleCatalog() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '')
  const [selectedRole, setSelectedRole] = useState(null)
  const [pagination, setPagination] = useState({
    page: Number(searchParams.get('page') ?? 1),
    limit: Number(searchParams.get('limit') ?? 12),
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  })

  const updateParams = useCallback(
    (updates) => {
      const nextParams = new URLSearchParams(searchParams)

      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') {
          nextParams.delete(key)
        } else {
          nextParams.set(key, String(value))
        }
      })

      setSearchParams(nextParams, { replace: true })
    },
    [searchParams, setSearchParams],
  )

  const page = Number(searchParams.get('page') ?? 1)
  const limit = Number(searchParams.get('limit') ?? 12)
  const department = searchParams.get('department') ?? 'All'
  const sort = searchParams.get('sort') ?? 'title'
  const order = searchParams.get('order') ?? 'asc'
  const search = searchParams.get('search') ?? ''
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      updateParams({
        search: searchInput.trim(),
        page: 1,
        limit,
        department: department !== 'All' ? department : '',
        sort,
        order,
      })
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [department, limit, order, searchInput, sort, updateParams])

  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getAllRoles({
        search,
        department: department === 'All' ? '' : department,
        page,
        limit,
        sort,
        order,
      })

      setRoles(Array.isArray(response?.data) ? response.data : [])
      const nextPagination =
        response?.pagination ?? { page: 1, limit, total: 0, pages: 1, hasNext: false, hasPrev: false }
      setPagination(nextPagination)
      setSelectedRole((current) =>
        current ? response?.data?.find((role) => role.id === current.id) ?? current : current,
      )
      setSearchInput(search)
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load roles.')
    } finally {
      setLoading(false)
    }
  }, [department, limit, order, page, search, searchParams, setSearchParams, sort])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadRoles()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [loadRoles])

  const totalPages = Number(pagination?.pages ?? 1)
  const totalItems = Number(pagination?.total ?? 0)

  const roleDetails = useMemo(
    () => roles.find((role) => role.id === selectedRole?.id) ?? selectedRole,
    [roles, selectedRole],
  )

  const handleRunGapAnalysis = (role) => {
    navigate(ROUTES.GAP_ANALYSIS, { state: { selectedRoleId: role.id } })
  }

  const handleOpenRole = (role) => {
    setSelectedRole(role)
  }

  if (loading) {
    return <Loader label="Loading role catalog..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="ROLES" onRetry={loadRoles} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Roles</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Career Role Catalog</h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-600">
            Browse roles, inspect the required skills, and launch a gap analysis with one click.
          </p>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[1.4fr_0.75fr_0.75fr]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by role title"
              className="w-full rounded-2xl border border-slate-200 bg-white/90 py-3 pl-11 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
            />
          </label>

          <select
            value={department}
            onChange={(event) => {
              updateParams({ department: event.target.value, page: 1 })
            }}
            className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
          >
            {departmentOptions.map((option) => (
              <option key={option} value={option}>
                {option === 'All' ? 'All departments' : option}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => {
              const nextSort = event.target.value
              updateParams({
                sort: nextSort,
                order: nextSort.startsWith('-') ? 'desc' : 'asc',
                page: 1,
              })
            }}
            className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <SlidersHorizontal className="h-4 w-4" />
          <span>
            Showing {roles.length} of {totalItems} roles
          </span>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {roles.length > 0 ? (
          roles.map((role, index) => (
            <motion.article
              key={role.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                    {role.department}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-950">{role.title}</h2>
                </div>
                <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                  {role.requiredSkills?.length ?? 0} skills
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600">
                  {role.experienceYears ?? 0} years experience
                </span>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {(role.requiredSkills ?? []).slice(0, 3).map((skill) => (
                  <span
                    key={`${role.id}-${getSkillLabel(skill)}`}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600"
                  >
                    {getSkillLabel(skill)}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button type="button" variant="secondary" onClick={() => handleOpenRole(role)}>
                  View details
                </Button>
                <Button type="button" onClick={() => handleRunGapAnalysis(role)}>
                  Run Gap Analysis
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.article>
          ))
        ) : (
          <div className="md:col-span-2 xl:col-span-3">
            <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
              <p className="text-lg font-semibold text-slate-950">No roles match your search</p>
              <p className="mt-2 text-sm text-slate-600">Try a different title or department filter.</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
          Page {pagination?.page ?? page} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => updateParams({ page: Math.max(1, page - 1) })}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          {Array.from({ length: totalPages }, (_, index) => index + 1)
            .slice(Math.max(0, page - 3), Math.min(totalPages, page + 2))
            .map((pageNumber) => (
              <Button
                key={pageNumber}
                type="button"
                variant={pageNumber === page ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => updateParams({ page: pageNumber })}
              >
                {pageNumber}
              </Button>
            ))}
          <Button
            type="button"
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => updateParams({ page: Math.min(totalPages, page + 1) })}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {roleDetails ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 px-4 py-8 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-2xl rounded-[2rem] border border-white/70 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.18)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
                  {roleDetails.department}
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">{roleDetails.title}</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  {roleDetails.description || 'No description provided for this role.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-950"
                aria-label="Close role details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {(roleDetails.requiredSkills ?? []).map((skill) => (
                <div
                  key={`${roleDetails.id}-${getSkillLabel(skill)}`}
                  className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-slate-950">{getSkillLabel(skill)}</p>
                    <p className="text-sm text-slate-600">Minimum level required</p>
                  </div>
                  <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                    {getLevelLabel(skill)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button type="button" onClick={() => handleRunGapAnalysis(roleDetails)}>
                Run Gap Analysis
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button type="button" variant="secondary" onClick={() => setSelectedRole(null)}>
                Close
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </section>
  )
}
