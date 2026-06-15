import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Download, Sparkles, Target } from 'lucide-react'
import { motion } from 'framer-motion'
import Button from '../../components/ui/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { ROUTES } from '../../constants/routes.js'
import { getMyAnalyses } from '../../services/gapAnalysisService.js'
import {
  exportRoadmapPdf,
  generateRoadmap,
  getMyRoadmap,
  updateMilestone,
  updateTask,
} from '../../services/roadmapService.js'

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{title}</h1>
      {description ? <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{description}</p> : null}
    </div>
  )
}

function ProgressBar({ value }) {
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
      <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${value}%` }} />
    </div>
  )
}

function MilestoneCard({ milestone, onToggleTask, onToggleMilestone }) {
  const taskCount = milestone.tasks.length
  const completedCount = milestone.tasks.filter((task) => task.completed).length
  const progress = taskCount ? Math.round((completedCount / taskCount) * 100) : 0

  return (
    <article className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Milestone</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{milestone.title}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{milestone.description}</p>
        </div>

        <button
          type="button"
          onClick={() => onToggleMilestone(milestone.id, !milestone.completed)}
          className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white"
        >
          Mark {milestone.completed ? 'incomplete' : 'complete'}
        </button>
      </div>

      <div className="mt-5 space-y-3">
        {milestone.tasks.map((task) => (
          <label
            key={task.id}
            className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
          >
            <span className="text-sm text-slate-700">{task.title}</span>
            <input
              type="checkbox"
              checked={task.completed}
              onChange={(event) => onToggleTask(milestone.id, task.id, event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-900"
            />
          </label>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-slate-600">Deadline: {new Date(milestone.deadline).toLocaleDateString()}</div>
        <div className="w-full sm:w-1/2">
          <ProgressBar value={progress} />
        </div>
      </div>
    </article>
  )
}

export default function Roadmap() {
  const navigate = useNavigate()
  const [roadmap, setRoadmap] = useState(null)
  const [analyses, setAnalyses] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingAction, setLoadingAction] = useState(false)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('timeline')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [roadmapResponse, analysesResponse] = await Promise.all([getMyRoadmap(), getMyAnalyses()])
      setRoadmap(roadmapResponse?.data ?? null)
      setAnalyses(analysesResponse?.data ?? [])
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load roadmap.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [loadData])

  const overallProgress = roadmap?.overallProgress ?? 0
  const latestAnalysisId = analyses[0]?.id ?? roadmap?.gapAnalysisId ?? null
  const weeklyView = viewMode === 'weekly'

  const handleGenerate = async () => {
    if (!latestAnalysisId) {
      toast.error('Run a gap analysis first.')
      return
    }

    try {
      setLoadingAction(true)
      const response = await generateRoadmap(latestAnalysisId)
      setRoadmap(response?.data ?? null)
      setViewMode('timeline')
      toast.success('Roadmap generated.')
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to generate roadmap.')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleToggleTask = async (milestoneId, taskId, completed) => {
    try {
      const response = await updateTask(milestoneId, taskId, completed)
      setRoadmap(response?.data ?? null)
      toast.success(completed ? 'Task marked complete.' : 'Task marked incomplete.')
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update milestone.')
    }
  }

  const handleToggleMilestone = async (milestoneId, completed) => {
    try {
      const response = await updateMilestone(milestoneId, completed)
      setRoadmap(response?.data ?? null)
      toast.success(completed ? 'Milestone completed.' : 'Milestone reopened.')
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update milestone.')
    }
  }

  const handleExport = () => {
    if (!roadmap?.id) {
      toast.error('Generate a roadmap first.')
      return
    }

    void (async () => {
      try {
        const blob = await exportRoadmapPdf()
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'roadmap.pdf'
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => window.URL.revokeObjectURL(url), 60_000)
        toast.success('Roadmap PDF downloaded.')
      } catch (requestError) {
        toast.error(requestError?.message ?? 'Unable to export roadmap PDF.')
      }
    })()
  }

  const handleViewGapAnalysis = () => {
    navigate(ROUTES.GAP_ANALYSIS)
  }

  const renderedMilestones = !roadmap?.milestones?.length
    ? []
    : weeklyView
      ? roadmap.milestones.slice(0, 2)
      : roadmap.milestones

  if (loading) {
    return <Loader label="Loading roadmap..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="ROADMAP" onRetry={loadData} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle
            eyebrow="Roadmap"
            title="Personalized learning roadmap"
            description="Generate milestone-based plans from your gap analysis results and track your progress week by week."
          />

          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={handleGenerate} loading={loadingAction}>
              <Sparkles className="h-4 w-4" />
              {roadmap ? 'Regenerate from latest analysis' : 'Generate from Gap Analysis'}
            </Button>
            <Button type="button" variant="secondary" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export roadmap as PDF
            </Button>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Overall progress</span>
            <span className="font-semibold text-slate-950">{overallProgress}%</span>
          </div>
          <ProgressBar value={overallProgress} />
          {roadmap?.startedAt ? (
            <p className="text-xs text-slate-500">Started {new Date(roadmap.startedAt).toLocaleString()}</p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={[
              'rounded-full px-4 py-2 text-sm font-medium transition',
              viewMode === 'timeline' ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600',
            ].join(' ')}
          >
            Timeline view
          </button>
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={[
              'rounded-full px-4 py-2 text-sm font-medium transition',
              viewMode === 'weekly' ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600',
            ].join(' ')}
          >
            Weekly breakdown
          </button>
          <Button type="button" variant="outline" size="sm" onClick={handleViewGapAnalysis}>
            <Target className="h-4 w-4" />
            View gap analysis
          </Button>
        </div>
      </div>

      {roadmap?.milestones?.length ? (
        <div className="space-y-5">
          {renderedMilestones.map((milestone, index) => (
            <motion.div
              key={milestone.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
            >
              <MilestoneCard
                milestone={milestone}
                onToggleTask={handleToggleTask}
                onToggleMilestone={handleToggleMilestone}
              />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
          <p className="text-lg font-semibold text-slate-950">No roadmap yet</p>
          <p className="mt-2 text-sm text-slate-600">
            Generate a roadmap from your latest gap analysis to start tracking milestones.
          </p>
          <div className="mt-5">
            <Button type="button" onClick={handleGenerate} loading={loadingAction}>
              <Sparkles className="h-4 w-4" />
              Generate roadmap
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
