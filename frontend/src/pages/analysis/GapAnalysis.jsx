import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Check, CircleDashed, Save, Sparkles, X } from 'lucide-react'
import { motion } from 'framer-motion'
import Button from '../../components/ui/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { ROUTES } from '../../constants/routes.js'
import { getAllRoles } from '../../services/roleService.js'
import { getMyAnalyses, runAnalysis, saveAnalysis } from '../../services/gapAnalysisService.js'

const scoreStyles = {
  red: 'text-rose-600',
  yellow: 'text-amber-500',
  green: 'text-emerald-600',
}

function ScoreRing({ value }) {
  const radius = 54
  const strokeWidth = 10
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (value / 100) * circumference
  const tone = value < 50 ? 'red' : value < 80 ? 'yellow' : 'green'

  return (
    <div className="relative flex items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
        <circle cx="70" cy="70" r={radius} strokeWidth={strokeWidth} className="fill-none text-slate-200" stroke="currentColor" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          strokeWidth={strokeWidth}
          className={`fill-none transition-all duration-700 ${scoreStyles[tone]}`}
          stroke="currentColor"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute text-center">
        <p className={`text-3xl font-semibold ${scoreStyles[tone]}`}>{value}%</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Match</p>
      </div>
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

function getTone(score) {
  if (score < 50) {
    return 'red'
  }

  if (score < 80) {
    return 'yellow'
  }

  return 'green'
}

function StatusPill({ children, tone }) {
  const toneClasses = {
    red: 'bg-rose-100 text-rose-800',
    yellow: 'bg-amber-100 text-amber-800',
    green: 'bg-emerald-100 text-emerald-800',
    slate: 'bg-slate-100 text-slate-700',
  }

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${toneClasses[tone] ?? toneClasses.slate}`}>{children}</span>
}

function formatAiRecommendation(item) {
  if (typeof item === 'string') {
    return {
      title: item,
      description: item,
      skillName: '',
      type: 'resource',
      confidence: null,
    }
  }

  return {
    title: item?.title ?? item?.name ?? item?.skillName ?? 'AI recommendation',
    description: item?.description ?? '',
    skillName: item?.skillName ?? '',
    type: item?.type ?? 'resource',
    confidence: item?.confidence ?? null,
  }
}

export default function GapAnalysis() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      roleId: '',
    },
  })

  const [roles, setRoles] = useState([])
  const [analyses, setAnalyses] = useState([])
  const [analysisPagination, setAnalysisPagination] = useState({
    page: Number(searchParams.get('page') ?? 1),
    limit: Number(searchParams.get('limit') ?? 5),
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  })
  const [loadingRoles, setLoadingRoles] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [currentAnalysis, setCurrentAnalysis] = useState(null)
  const [selectedAnalysisId, setSelectedAnalysisId] = useState('')
  const page = Number(searchParams.get('page') ?? 1)
  const limit = Number(searchParams.get('limit') ?? 5)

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

  const loadInitialData = useCallback(async () => {
    setError('')
    setLoadingRoles(true)
    setLoadingHistory(true)

    try {
      const [rolesResponse, historyResponse] = await Promise.all([
        getAllRoles({ limit: 1000, sort: 'title' }),
        getMyAnalyses({ page, limit }),
      ])
      setRoles(rolesResponse?.data ?? [])
      setAnalyses(historyResponse?.data ?? [])
      setAnalysisPagination(
        historyResponse?.pagination ?? {
          page,
          limit,
          total: 0,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
      )
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load gap analysis data.')
    } finally {
      setLoadingRoles(false)
      setLoadingHistory(false)
    }
  }, [limit, page])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadInitialData()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [loadInitialData])

  useEffect(() => {
    const preselectedRoleId = location.state?.selectedRoleId

    if (preselectedRoleId) {
      setSelectedAnalysisId(preselectedRoleId)
      reset({ roleId: preselectedRoleId })
    }
  }, [location.state, reset])

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === selectedAnalysisId || role.id === currentAnalysis?.roleId) ?? null,
    [currentAnalysis?.roleId, roles, selectedAnalysisId],
  )

  const activeAnalysis = currentAnalysis

  const onRunAnalysis = async ({ roleId }) => {
    try {
      setAnalyzing(true)
      setError('')
      const response = await runAnalysis(roleId)
      const analysis = response?.data ?? response
      setCurrentAnalysis(analysis)
      setSelectedAnalysisId(analysis.roleId)
      toast.success('Analysis completed.')
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to run analysis.')
    } finally {
      setAnalyzing(false)
    }
  }

  const onSaveAnalysis = async () => {
    if (!activeAnalysis) {
      toast.error('Run an analysis first.')
      return
    }

    try {
      setSaving(true)
      const response = await saveAnalysis(activeAnalysis.roleId)
      const savedAnalysis = response?.data ?? response
      setCurrentAnalysis(savedAnalysis)
      setSelectedAnalysisId(savedAnalysis.roleId)
      await loadInitialData()
      toast.success('Analysis saved.')
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to save analysis.')
    } finally {
      setSaving(false)
    }
  }

  const handleHistoryClick = (analysis) => {
    setCurrentAnalysis(analysis)
    setSelectedAnalysisId(analysis.roleId)
    reset({ roleId: analysis.roleId })
  }

  const handlePageChange = (nextPage) => {
    updateParams({ page: nextPage, limit })
  }

  const handleViewRoles = () => {
    navigate(ROUTES.ROLES)
  }

  const selectedRoleTitle = selectedRole?.title ?? 'Select a role'
  const activeTone = getTone(activeAnalysis?.matchScore ?? 0)

  if (loadingRoles || loadingHistory) {
    return <Loader label="Loading gap analysis..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="GAP" onRetry={loadInitialData} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Gap Analysis</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
            Skill Gap Intelligence
          </h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-600">
            Choose a role, run an analysis, and save the results for future review.
          </p>
        </div>

        <form className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]" onSubmit={handleSubmit(onRunAnalysis)}>
          <div className="space-y-2">
            <label htmlFor="roleId" className="text-sm font-medium text-slate-700">
              Role selector <span className="text-rose-600">*</span>
            </label>
            <select
              id="roleId"
              className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
              {...register('roleId', { required: 'Please select a role' })}
            >
              <option value="">Select a role</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.title} - {role.department}
                </option>
              ))}
            </select>
            {errors.roleId ? <p className="text-sm text-rose-600">{errors.roleId.message}</p> : null}
          </div>

          <div className="flex items-end">
            <Button type="button" loading={analyzing} onClick={handleSubmit(onRunAnalysis)}>
            <CircleDashed className="h-4 w-4" />
            Run Analysis
          </Button>
        </div>
      </form>
      </div>

      {activeAnalysis ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <section className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <SectionTitle
                eyebrow="Result"
                title="Match score"
                description={`Deterministic scoring for ${selectedRoleTitle}.`}
              />
              <div className="mt-8 grid place-items-center">
                <ScoreRing value={activeAnalysis.matchScore ?? 0} />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <StatusPill tone={activeTone}>{activeAnalysis.matchScore ?? 0}% match</StatusPill>
                <StatusPill tone="slate">No AI scoring</StatusPill>
              </div>

              <div className="mt-6 space-y-3">
                {(activeAnalysis.componentScores ?? []).map((component) => (
                  <div key={component.key} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-950">{component.label}</p>
                        <p className="text-xs text-slate-500">Weight {component.weight}%</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-950">{component.score}%</p>
                        <p className="text-xs text-slate-500">Contribution {component.weightedScore}%</p>
                      </div>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-slate-200">
                      <div
                        className="h-2 rounded-full bg-slate-950"
                        style={{ width: `${component.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-5">
              <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
                <SectionTitle eyebrow="Matched" title="Current skills matched" />
                <div className="mt-5 space-y-3">
                  {(activeAnalysis.currentSkillsMatched ?? []).length > 0 ? (
                    activeAnalysis.currentSkillsMatched.map((item) => (
                      <div key={item.skill} className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                        <Check className="h-4 w-4" />
                        <span className="font-medium">{item.skill}</span>
                        <span className="text-emerald-700">({item.yourLevel})</span>
                        <span className="ml-auto text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                          Weight {item.weight}%
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No matches yet.</p>
                  )}
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
                <SectionTitle eyebrow="Missing" title="Missing skills" />
                <div className="mt-5 space-y-3">
                  {(activeAnalysis.missingSkills ?? []).length > 0 ? (
                    activeAnalysis.missingSkills.map((item) => (
                      <div key={item.skill} className="flex items-center gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
                        <X className="h-4 w-4" />
                        <span className="font-medium">{item.skill}</span>
                        <span className="text-rose-700">
                          required {item.requiredLevel}, yours {item.yourLevel}
                        </span>
                        <span className="ml-auto text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
                          {item.priority} priority
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No missing skills detected.</p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            <SectionTitle
              eyebrow="Breakdown"
              title="Skill gap table"
              description="Transparent score table showing why each skill helped or hurt the result."
            />
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-0">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-[0.25em] text-slate-500">
                    <th className="border-b border-slate-200 px-4 py-3">Skill</th>
                    <th className="border-b border-slate-200 px-4 py-3">Required Level</th>
                    <th className="border-b border-slate-200 px-4 py-3">Your Level</th>
                    <th className="border-b border-slate-200 px-4 py-3">Evidence</th>
                    <th className="border-b border-slate-200 px-4 py-3">Weight</th>
                    <th className="border-b border-slate-200 px-4 py-3">Scores</th>
                    <th className="border-b border-slate-200 px-4 py-3">Gap</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeAnalysis.skillGaps ?? []).map((row) => (
                    <tr key={row.skill} className="text-sm text-slate-700">
                      <td className="border-b border-slate-100 px-4 py-3 font-medium text-slate-950">
                        {row.skill}
                      </td>
                      <td className="border-b border-slate-100 px-4 py-3">{row.requiredLevel}</td>
                      <td className="border-b border-slate-100 px-4 py-3">{row.yourLevel}</td>
                      <td className="border-b border-slate-100 px-4 py-3">
                        {row.matched ? row.verificationStatus : 'no evidence'}
                      </td>
                      <td className="border-b border-slate-100 px-4 py-3">{row.weight}%</td>
                      <td className="border-b border-slate-100 px-4 py-3">
                        Core {row.coreEligibilityScore}%, Evidence {row.evidenceQualityScore}%,
                        Match {row.compatibilityScore}%, Trust {row.trustRecencyScore}%
                      </td>
                      <td className="border-b border-slate-100 px-4 py-3">{row.gap}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <SectionTitle eyebrow="Recommendations" title="Learning recommendations" />
              <div className="mt-5 space-y-3">
                {(activeAnalysis.recommendations ?? []).map((item) => (
                  <div key={item} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-600">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <SectionTitle
                eyebrow="AI Assist"
                title="AI recommendations"
                description="These suggestions are generated separately from the deterministic score and validated before display."
              />
              <div className="mt-5 space-y-3">
                {(activeAnalysis.aiRecommendations ?? []).length > 0 ? (
                  activeAnalysis.aiRecommendations.map((item, index) => {
                    const recommendation = formatAiRecommendation(item)

                    return (
                      <div key={`${recommendation.title}-${index}`} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-slate-950">{recommendation.title}</p>
                          <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
                            {recommendation.type}
                          </span>
                        </div>
                        {recommendation.skillName ? (
                          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                            Skill: {recommendation.skillName}
                          </p>
                        ) : null}
                        {recommendation.description ? <p className="mt-2 text-slate-600">{recommendation.description}</p> : null}
                        {recommendation.confidence !== null ? (
                          <p className="mt-2 text-xs text-slate-500">Confidence {recommendation.confidence}%</p>
                        ) : null}
                      </div>
                    )
                  })
                ) : (
                  <p className="text-sm text-slate-500">No AI recommendations available for this analysis.</p>
                )}
              </div>
              {activeAnalysis.aiMetadata ? (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600">
                  <p className="font-semibold text-slate-950">AI metadata</p>
                  <p>Model: {activeAnalysis.aiMetadata.model ?? 'deterministic'}</p>
                  <p>Provider: {activeAnalysis.aiMetadata.provider ?? 'deterministic'}</p>
                  <p>Request version: {activeAnalysis.aiMetadata.requestVersion ?? 'n/a'}</p>
                  <p>Confidence: {activeAnalysis.aiMetadata.confidence ?? 'n/a'}%</p>
                  <p>Fallback used: {activeAnalysis.aiMetadata.fallbackUsed ? 'Yes' : 'No'}</p>
                </div>
              ) : null}
            </div>

            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <SectionTitle eyebrow="Actions" title="Save and revisit later" />
              <div className="mt-5 flex flex-wrap gap-3">
                <Button type="button" onClick={onSaveAnalysis} loading={saving}>
                  <Save className="h-4 w-4" />
                  Save analysis
                </Button>
                <Button type="button" variant="secondary" onClick={handleViewRoles}>
                  View roles
                </Button>
              </div>
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-600">
                The score is fully deterministic. The backend only uses profile completeness, skill evidence,
                proficiency, and recency to calculate the result.
              </div>
            </div>
          </section>
        </motion.div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
          <p className="text-lg font-semibold text-slate-950">Run an analysis to see your results</p>
          <p className="mt-2 text-sm text-slate-600">
            Select a role and compare your current skills against the requirements.
          </p>
        </div>
      )}

      <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <SectionTitle
          eyebrow="History"
          title="Saved analyses"
          description="Previous deterministic analyses saved from the backend."
        />

        <div className="mt-6 space-y-4">
          {analyses.length > 0 ? (
            analyses.map((analysis) => (
              <button
                key={analysis.id}
                type="button"
                onClick={() => handleHistoryClick(analysis)}
                className={[
                  'w-full rounded-3xl border px-4 py-4 text-left transition',
                  selectedAnalysisId === analysis.roleId
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{analysis.roleTitle}</p>
                    <p className={selectedAnalysisId === analysis.roleId ? 'text-sm text-slate-200' : 'text-sm text-slate-500'}>
                      {analysis.department}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold">{analysis.matchScore}%</p>
                    <p className={selectedAnalysisId === analysis.roleId ? 'text-xs text-slate-300' : 'text-xs text-slate-500'}>
                      {analysis.calculatedAt
                        ? new Date(analysis.calculatedAt).toLocaleString()
                        : analysis.createdAt
                          ? new Date(analysis.createdAt).toLocaleString()
                          : 'Saved analysis'}
                    </p>
                  </div>
                </div>
              </button>
            ))
          ) : (
            <p className="text-sm text-slate-500">No saved analyses yet.</p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!analysisPagination.hasPrev}
            onClick={() => handlePageChange(Math.max(1, page - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-600">
            Page {analysisPagination.page} of {analysisPagination.pages}
          </span>
          <div className="flex gap-2">
            {Array.from({ length: analysisPagination.pages }, (_, index) => index + 1)
              .slice(Math.max(0, page - 3), Math.min(analysisPagination.pages, page + 2))
              .map((pageNumber) => (
                <Button
                  key={pageNumber}
                  type="button"
                  size="sm"
                  variant={pageNumber === page ? 'primary' : 'secondary'}
                  onClick={() => handlePageChange(pageNumber)}
                >
                  {pageNumber}
                </Button>
              ))}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!analysisPagination.hasNext}
            onClick={() => handlePageChange(Math.min(analysisPagination.pages, page + 1))}
          >
            Next
          </Button>
        </div>
      </section>
    </section>
  )
}
