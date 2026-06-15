import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Edit3,
  Filter,
  FolderKanban,
  Plus,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { addSkill, deleteSkill, downloadSkillEvidence, getMySkills, updateSkill } from '../../services/skillService.js'

const defaultValues = {
  skillName: '',
  proficiencyLevel: 'Beginner',
  evidenceType: 'Certificate',
  description: '',
}

const statusOptions = ['all', 'pending', 'verified', 'rejected']
const PAGE_SIZE = 8
const MAX_FILE_SIZE = 50 * 1024 * 1024

const statusStyles = {
  pending: 'bg-amber-100 text-amber-800 ring-1 ring-amber-200',
  verified: 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 ring-1 ring-rose-200',
}

const evidenceIcons = {
  Certificate: Award,
  Project: FolderKanban,
  Internship: BriefcaseBusiness,
}

function normalizeStatus(value) {
  return String(value ?? '').trim().toLowerCase()
}

function getStatusLabel(status) {
  const normalized = normalizeStatus(status)
  return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : 'Pending'
}

function getEvidenceMeta(type) {
  const Icon = evidenceIcons[type] ?? Upload

  return {
    icon: Icon,
    label: type || 'Unknown',
  }
}

function getFileName(fileName = '', fileUrl = '') {
  if (fileName) {
    return fileName
  }

  if (!fileUrl) {
    return ''
  }

  try {
    return new URL(fileUrl).pathname.split('/').pop() ?? ''
  } catch (_error) {
    return fileUrl.split('/').pop() ?? ''
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Unable to read the selected file.'))
    reader.readAsDataURL(file)
  })
}

function canEditSkill(skill) {
  return normalizeStatus(skill?.verificationStatus) === 'pending'
}

function isPreviewable(fileName = '', fileUrl = '') {
  return /\.(png|jpg|jpeg|gif|webp|pdf)$/i.test(fileName || fileUrl) || /^data:(image|application\/pdf)/i.test(fileUrl)
}

export default function SkillEvidence() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [filterInput, setFilterInput] = useState(searchParams.get('status') ?? 'all')
  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '')
  const [editingSkill, setEditingSkill] = useState(null)
  const [selectedFileName, setSelectedFileName] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [pagination, setPagination] = useState({
    page: Number(searchParams.get('page') ?? 1),
    limit: Number(searchParams.get('limit') ?? PAGE_SIZE),
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  })

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues,
  })

  const watchedEvidenceType = watch('evidenceType')
  const page = Number(searchParams.get('page') ?? 1)
  const limit = Number(searchParams.get('limit') ?? PAGE_SIZE)
  const status = searchParams.get('status') ?? ''
  const search = searchParams.get('search') ?? ''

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

  const loadSkills = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getMySkills({
        page,
        limit,
        status: status === 'all' ? '' : status,
        search,
      })
      setSkills(Array.isArray(response?.data) ? response.data : [])
      setPagination(
        response?.pagination ?? {
          page,
          limit,
          total: 0,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
      )
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load skills.')
    } finally {
      setLoading(false)
    }
  }, [limit, page, search, status])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadSkills()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [loadSkills])

  useEffect(() => {
    setFilterInput(status === '' ? 'all' : status)
  }, [status])

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      updateParams({ search: searchInput.trim(), page: 1, limit })
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [limit, searchInput, updateParams])

  const clearForm = () => {
    setEditingSkill(null)
    setSelectedFileName('')
    setSelectedFile(null)
    reset(defaultValues)
    setValue('evidenceFile', null)
  }

  const startEdit = (skill) => {
    if (!canEditSkill(skill)) {
      toast.error('Only pending skill evidence can be edited.')
      return
    }

    setEditingSkill(skill)
    setSelectedFileName(getFileName(skill.fileName, skill.fileUrl))
    setSelectedFile(null)
    reset({
      skillName: skill.skillName ?? '',
      proficiencyLevel: skill.proficiencyLevel ?? 'Beginner',
      evidenceType: skill.evidenceType ?? 'Certificate',
      description: skill.description ?? '',
    })
  }

  const onSubmit = async (values) => {
    try {
      setSubmitting(true)

      const nextFile = selectedFile ?? null
      let fileUrl = editingSkill?.fileUrl ?? ''
      let fileName = editingSkill?.fileName ?? ''

      if (nextFile) {
        fileUrl = await fileToDataUrl(nextFile)
        fileName = nextFile.name
      }

      if (!fileUrl) {
        throw new Error('Evidence file is required.')
      }

      const payload = {
        skillName: values.skillName.trim(),
        proficiencyLevel: values.proficiencyLevel,
        evidenceType: values.evidenceType,
        description: values.description?.trim() ?? '',
        fileUrl,
        fileName,
      }

      if (editingSkill) {
        if (!canEditSkill(editingSkill)) {
          throw new Error('Only pending skill evidence can be updated.')
        }

        await updateSkill(editingSkill.id, payload)
        toast.success('Skill updated successfully.')
      } else {
        await addSkill(payload)
        toast.success('Skill added successfully.')
      }

      clearForm()
      await loadSkills()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to save skill.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (skill) => {
    if (normalizeStatus(skill?.verificationStatus) === 'verified') {
      toast.error('Verified skills cannot be deleted.')
      return
    }

    if (!window.confirm('Delete this skill evidence?')) {
      return
    }

    try {
      setSubmitting(true)
      await deleteSkill(skill.id)
      toast.success('Skill deleted successfully.')
      if (editingSkill?.id === skill.id) {
        clearForm()
      }
      await loadSkills()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to delete skill.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenFile = async (skill) => {
    if (!skill?.id) {
      return
    }

    try {
      const blob = await downloadSkillEvidence(skill.id)
      const fileUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = fileUrl
      link.target = '_blank'
      link.rel = 'noreferrer'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => window.URL.revokeObjectURL(fileUrl), 60_000)
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to open file.')
    }
  }

  if (loading) {
    return <Loader label="Loading skill evidence..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="SKILLS" onRetry={loadSkills} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Skills</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Skill Evidence Manager</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
              Upload evidence, track review status, and keep every verified skill in one place.
            </p>
          </div>

          {editingSkill ? (
            <Button type="button" variant="secondary" onClick={clearForm}>
              Cancel edit
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="mb-5 flex items-center gap-3">
            <div className="inline-flex rounded-2xl bg-slate-950 p-3 text-white">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-950">
                {editingSkill ? 'Edit skill evidence' : 'Add new skill evidence'}
              </h2>
              <p className="text-sm text-slate-600">
                {editingSkill ? 'Pending items can be updated and re-uploaded.' : 'Upload a file and save the URL to the skill record.'}
              </p>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <Input
              label="Skill Name"
              required
              register={register}
              name="skillName"
              validation={{ required: 'Skill name is required' }}
              error={errors.skillName?.message}
              placeholder="e.g. React"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700" htmlFor="proficiencyLevel">
                  Proficiency Level <span className="ml-1 text-rose-600">*</span>
                </label>
                <select
                  id="proficiencyLevel"
                  className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
                  {...register('proficiencyLevel', { required: 'Proficiency level is required' })}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                {errors.proficiencyLevel ? <p className="text-sm text-rose-600">{errors.proficiencyLevel.message}</p> : null}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700" htmlFor="evidenceType">
                  Evidence Type <span className="ml-1 text-rose-600">*</span>
                </label>
                <select
                  id="evidenceType"
                  className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
                  {...register('evidenceType', { required: 'Evidence type is required' })}
                >
                  <option value="Certificate">Certificate</option>
                  <option value="Project">Project</option>
                  <option value="Internship">Internship</option>
                </select>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  {(() => {
                    const MetaIcon = getEvidenceMeta(watchedEvidenceType).icon
                    return <MetaIcon className="h-4 w-4" />
                  })()}
                  <span>Selected type: {getEvidenceMeta(watchedEvidenceType).label}</span>
                </div>
                {errors.evidenceType ? <p className="text-sm text-rose-600">{errors.evidenceType.message}</p> : null}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
                placeholder="Add context about the skill evidence"
                {...register('description')}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="evidenceFile">
                Evidence File
              </label>
                <input
                  id="evidenceFile"
                  type="file"
                  className="w-full rounded-2xl border border-dashed border-slate-300 bg-white/90 px-4 py-3 text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-950 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:border-slate-400"
                  accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx"
                  onChange={(event) => {
                    const nextFile = event.target.files?.[0] ?? null
                    if (nextFile && nextFile.size > MAX_FILE_SIZE) {
                      toast.error('Please upload a file that is 50MB or smaller.')
                      event.target.value = ''
                      return
                    }

                    setSelectedFile(nextFile)
                    setSelectedFileName(nextFile?.name ?? '')
                    setValue('evidenceFile', event.target.files, { shouldDirty: true })
                  }}
                />
              <p className="text-xs text-slate-500">
                {selectedFileName
                  ? `Selected file: ${selectedFileName}`
                  : editingSkill?.fileUrl
                    ? `Current file: ${getFileName(editingSkill.fileName, editingSkill.fileUrl)}`
                    : 'Upload a certificate, project export, or internship evidence file.'}
              </p>
            </div>

            <Button type="submit" loading={submitting} fullWidth>
              {editingSkill ? 'Update skill' : 'Add skill'}
            </Button>
          </form>
        </div>

      <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div className="inline-flex rounded-2xl bg-slate-950 p-3 text-white">
                <Filter className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-950">Existing skills</h2>
                <p className="text-sm text-slate-600">Filter by review status and manage evidence records.</p>
            </div>
          </div>

            <div className="grid gap-3 md:grid-cols-[1fr_220px]">
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by skill name or evidence type"
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900"
              />
              <select
                value={filterInput}
                onChange={(event) => {
                  const nextValue = event.target.value
                  setFilterInput(nextValue)
                  updateParams({
                    status: nextValue === 'all' ? '' : nextValue,
                    page: 1,
                    limit,
                  })
                }}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900"
              >
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option === 'all' ? 'All statuses' : getStatusLabel(option)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {skills.length > 0 ? (
              skills.map((skill) => {
                const normalizedStatus = normalizeStatus(skill.verificationStatus)
                const EvidenceIcon = getEvidenceMeta(skill.evidenceType).icon
                const canDelete = normalizedStatus !== 'verified'
                const canUpdate = normalizedStatus === 'pending'

                return (
                  <article key={skill.id} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-lg font-semibold text-slate-950">{skill.skillName}</h3>
                          <span
                            className={[
                              'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize',
                              statusStyles[normalizedStatus] ?? 'bg-slate-200 text-slate-700',
                            ].join(' ')}
                          >
                            {normalizedStatus === 'pending' ? (
                              <Clock3 className="h-3.5 w-3.5" />
                            ) : normalizedStatus === 'verified' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" />
                            )}
                            {getStatusLabel(normalizedStatus)}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-medium text-slate-700">
                            <EvidenceIcon className="h-3.5 w-3.5" />
                            {skill.evidenceType}
                          </span>
                          <span className="rounded-full bg-white px-3 py-1 font-medium text-slate-700">
                            Level: {skill.proficiencyLevel}
                          </span>
                        </div>

                        <p className="text-sm leading-7 text-slate-600">{skill.description || 'No description provided.'}</p>

                        {skill.fileUrl ? (
                          <div className="rounded-2xl border border-slate-200 bg-white p-3">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-950">Evidence file</p>
                                <p className="text-xs text-slate-500">{getFileName(skill.fileName, skill.fileUrl)}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenFile(skill)}
                                className="text-sm font-semibold text-slate-950 underline decoration-slate-400 underline-offset-4"
                              >
                                Open file
                              </button>
                            </div>

                            {isPreviewable(skill.fileName, skill.fileUrl) ? (
                              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                                {/\.(pdf)$/i.test(getFileName(skill.fileName, skill.fileUrl)) || /^data:application\/pdf/i.test(skill.fileUrl) ? (
                                  <iframe
                                    src={skill.fileUrl}
                                    title={`${skill.skillName} evidence preview`}
                                    className="h-56 w-full"
                                  />
                                ) : (
                                  <img
                                    src={skill.fileUrl}
                                    alt={`${skill.skillName} evidence preview`}
                                    className="h-56 w-full object-cover"
                                  />
                                )}
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        {normalizedStatus === 'rejected' && skill.verificationComment ? (
                          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                            <p className="font-semibold">Reviewer comment</p>
                            <p className="mt-1 leading-6">{skill.verificationComment}</p>
                          </div>
                        ) : null}

                        {normalizedStatus === 'verified' ? (
                          <p className="text-xs text-slate-500">
                            Verified by {skill.verifiedByName || 'reviewer'} on{' '}
                            {skill.verifiedAt ? new Date(skill.verifiedAt).toLocaleString() : 'recently'}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={!canUpdate}
                          onClick={() => startEdit(skill)}
                        >
                          <Edit3 className="h-4 w-4" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          disabled={!canDelete}
                          onClick={() => handleDelete(skill)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </article>
                )
              })
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-lg font-semibold text-slate-950">No skills found</p>
                <p className="mt-2 text-sm text-slate-600">Try another filter or add your first skill evidence entry.</p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Page {pagination.page} of {pagination.pages} - {pagination.total} records
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!pagination.hasPrev}
                onClick={() => updateParams({ page: Math.max(1, page - 1) })}
              >
                Previous
              </Button>
              <div className="flex gap-2">
                {Array.from({ length: pagination.pages }, (_, index) => index + 1)
                  .slice(Math.max(0, page - 3), Math.min(pagination.pages, page + 2))
                  .map((pageNumber) => (
                    <Button
                      key={pageNumber}
                      type="button"
                      size="sm"
                      variant={pageNumber === page ? 'primary' : 'secondary'}
                      onClick={() => updateParams({ page: pageNumber })}
                    >
                      {pageNumber}
                    </Button>
                  ))}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!pagination.hasNext}
                onClick={() => updateParams({ page: Math.min(pagination.pages, page + 1) })}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
