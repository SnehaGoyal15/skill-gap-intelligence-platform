import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { FileText, Sparkles, UploadCloud, Save, X } from 'lucide-react'
import Button from '../ui/Button.jsx'
import { extractResumeSkills } from '../../services/aiService.js'

function confidenceLabel(value = 0) {
  if (value >= 80) {
    return 'High'
  }

  if (value >= 60) {
    return 'Medium'
  }

  return 'Low'
}

function getSkillName(skill = {}) {
  return String(skill.skillName ?? skill.name ?? '').trim()
}

function getSkillLevel(skill = {}) {
  return String(skill.proficiencyLevel ?? skill.proficiency ?? skill.level ?? '').trim()
}

export default function ResumeUploader({ onSaveToProfile, onExtracted }) {
  const [file, setFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const progressRef = useRef(null)

  useEffect(() => {
    return () => {
      if (progressRef.current) {
        window.clearInterval(progressRef.current)
      }
    }
  }, [])

  const resetProgress = () => {
    if (progressRef.current) {
      window.clearInterval(progressRef.current)
      progressRef.current = null
    }
    setProgress(0)
  }

  const startProgress = () => {
    resetProgress()
    setProgress(8)
    progressRef.current = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 92) {
          if (progressRef.current) {
            window.clearInterval(progressRef.current)
            progressRef.current = null
          }
          return 92
        }

        return current + 8
      })
    }, 240)
  }

  const handleAnalyze = async () => {
    if (!file) {
      toast.error('Please select a PDF resume first.')
      return
    }

    try {
      setLoading(true)
      startProgress()
      const response = await extractResumeSkills(file)
      const nextResult = response?.data ?? response
      setResult(nextResult)
      setProgress(100)
      toast.success('Resume skills extracted.')
      onExtracted?.(nextResult)
    } catch (error) {
      toast.error(error?.message ?? 'Unable to extract resume skills.')
      setResult(null)
    } finally {
      setLoading(false)
      window.setTimeout(() => resetProgress(), 500)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragActive(false)

    const nextFile = event.dataTransfer.files?.[0] ?? null
    if (!nextFile) {
      return
    }

    if (nextFile.type !== 'application/pdf' && !nextFile.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a PDF file.')
      return
    }

    setFile(nextFile)
  }

  const handlePickFile = (event) => {
    const nextFile = event.target.files?.[0] ?? null
    if (!nextFile) {
      return
    }

    if (nextFile.type !== 'application/pdf' && !nextFile.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a PDF file.')
      return
    }

    setFile(nextFile)
  }

  const handleSave = async () => {
    if (!result?.skills?.length) {
      toast.error('No extracted skills to save.')
      return
    }

    if (typeof onSaveToProfile !== 'function') {
      toast('Connect this component to the profile save flow to enable saving.')
      return
    }

    try {
      await onSaveToProfile(result.skills)
      toast.success('Saved to profile.')
    } catch (error) {
      toast.error(error?.message ?? 'Unable to save to profile.')
    }
  }

  const extractedSkills = Array.isArray(result?.skills)
    ? result.skills
    : Array.isArray(result?.extractedSkills)
      ? result.extractedSkills
      : []
  const overallConfidence = Number(result?.confidence ?? 0)

  return (
    <section className="space-y-5 rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">AI Assist</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Resume Skill Extractor</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
            Upload a PDF resume to extract skills with confidence scores. AI output is validated and falls back to deterministic extraction if needed.
          </p>
        </div>
        <Sparkles className="h-6 w-6 text-slate-500" />
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={[
          'rounded-3xl border-2 border-dashed px-5 py-8 transition',
          dragActive ? 'border-slate-950 bg-slate-50' : 'border-slate-200 bg-slate-50/70',
        ].join(' ')}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="rounded-2xl bg-slate-950 p-4 text-white">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-semibold text-slate-950">Drag and drop a PDF resume</p>
            <p className="mt-1 text-sm text-slate-600">Or choose a file to run AI extraction.</p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm ring-1 ring-slate-200">
            <FileText className="h-4 w-4" />
            Select PDF
            <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={handlePickFile} />
          </label>
          {file ? <p className="text-sm text-slate-600">Selected file: {file.name}</p> : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" loading={loading} onClick={handleAnalyze} disabled={!file}>
          Extract skills
        </Button>
        <Button type="button" variant="secondary" onClick={handleSave} disabled={!extractedSkills.length}>
          <Save className="h-4 w-4" />
          Save to profile
        </Button>
        {file ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setFile(null)
              setResult(null)
              resetProgress()
            }}
          >
            <X className="h-4 w-4" />
            Clear
          </Button>
        ) : null}
      </div>

      {loading || progress > 0 ? (
        <div className="space-y-2">
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="h-2 rounded-full bg-slate-950 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-slate-500">
            {progress < 100 ? 'Processing resume' : 'Done'}
          </p>
        </div>
      ) : null}

      {result ? (
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-950">Extraction complete</p>
              <p className="text-xs text-slate-500">
                Confidence {confidenceLabel(overallConfidence)} {overallConfidence ? `(${overallConfidence}%)` : ''}
              </p>
            </div>
            <div className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
              {extractedSkills.length} skills found
            </div>
          </div>

          {Array.isArray(result.limitations) && result.limitations.length > 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">AI limitations</p>
              <ul className="mt-2 space-y-1">
                {result.limitations.map((item) => (
                  <li key={item}>- {item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-3">
            {extractedSkills.length > 0 ? (
              extractedSkills.map((skill) => (
                <div
                  key={`${getSkillName(skill) || 'skill'}-${getSkillLevel(skill) || 'level'}-${skill.evidence ?? skill.reason ?? ''}`}
                  className="rounded-2xl border border-white bg-white px-4 py-3 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{getSkillName(skill) || 'Skill'}</p>
                      <p className="text-xs text-slate-500">{skill.evidence || skill.reason || 'Detected from resume'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-950">{getSkillLevel(skill) || 'Beginner'}</p>
                      <p className="text-xs text-slate-500">Confidence {skill.confidence ?? 0}%</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No skills detected. Try a different PDF or a clearer resume.</p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  )
}
