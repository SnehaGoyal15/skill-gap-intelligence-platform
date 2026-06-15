import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  Camera,
  Check,
  ClipboardList,
  Clock3,
  History,
  Pencil,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserRoundPlus,
  X,
} from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import ResumeUploader from '../../components/ai/ResumeUploader.jsx'
import {
  createProfile,
  getProfile,
  getProfileHistory,
  submitProfile,
  updateProfile,
} from '../../services/profileService.js'

const defaultValues = {
  enrollmentId: '',
  department: '',
  semester: '',
  bio: '',
  skills: [],
}

const lockedStatuses = new Set(['submitted', 'under_review', 'approved', 'completed'])
const editableStatuses = new Set(['draft', 'rejected'])

const statusStyles = {
  draft: 'bg-slate-100 text-slate-700 ring-slate-200',
  submitted: 'bg-amber-100 text-amber-800 ring-amber-200',
  under_review: 'bg-blue-100 text-blue-800 ring-blue-200',
  approved: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 ring-rose-200',
  completed: 'bg-violet-100 text-violet-800 ring-violet-200',
}

const statusLabels = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  completed: 'Completed',
}

function formatDate(value) {
  if (!value) {
    return '--'
  }

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function classifyError(error) {
  const status = error?.status ?? error?.response?.status

  if (status === 403) {
    return {
      type: 'permission',
      message: error?.message ?? 'You do not have permission to perform this action.',
    }
  }

  if (status === 400 || status === 422) {
    return {
      type: 'validation',
      message: error?.message ?? 'Please correct the highlighted fields and try again.',
    }
  }

  return {
    type: 'server',
    message: error?.message ?? 'Something went wrong. Please try again.',
  }
}

function StatusBadge({ status }) {
  const normalizedStatus = status ?? 'draft'
  const label = statusLabels[normalizedStatus] ?? normalizedStatus
  const style = statusStyles[normalizedStatus] ?? statusStyles.draft

  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] ring-1',
        style,
      ].join(' ')}
    >
      {label}
    </span>
  )
}

function AlertBanner({ type, title, message }) {
  const styles = {
    validation: 'border-amber-200 bg-amber-50 text-amber-900',
    permission: 'border-rose-200 bg-rose-50 text-rose-900',
    server: 'border-slate-200 bg-slate-50 text-slate-900',
  }

  const icons = {
    validation: <AlertTriangle className="h-5 w-5 text-amber-600" />,
    permission: <ShieldAlert className="h-5 w-5 text-rose-600" />,
    server: <AlertTriangle className="h-5 w-5 text-slate-600" />,
  }

  return (
    <div className={['rounded-3xl border p-4 shadow-sm', styles[type] ?? styles.server].join(' ')}>
      <div className="flex items-start gap-3">
        {icons[type] ?? icons.server}
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-1 text-sm leading-6">{message}</p>
        </div>
      </div>
    </div>
  )
}

export default function StudentProfile() {
  const [profile, setProfile] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [skillDraft, setSkillDraft] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues,
    mode: 'onChange',
  })

  const skills = useWatch({ control, name: 'skills' }) ?? []
  const canEdit = !profile || editableStatuses.has(profile.status ?? 'draft')
  const isLocked = Boolean(profile && lockedStatuses.has(profile.status ?? 'draft'))
  const showWorkspace = Boolean(profile) || editing
  const showSubmitButton = Boolean(profile) && editableStatuses.has(profile.status ?? 'draft') && !editing

  const initials = useMemo(() => {
    const name = profile?.fullName ?? 'S'
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  }, [profile])

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setLoadError(null)

    try {
      const [profileResult, historyResult] = await Promise.allSettled([getProfile(), getProfileHistory()])

      if (profileResult.status === 'rejected') {
        throw profileResult.reason
      }

      const profileData = profileResult.value?.data ?? null
      const historyData = historyResult.status === 'fulfilled' ? historyResult.value?.data ?? [] : []

      setProfile(profileData)
      setHistory(historyData)
      reset({
        enrollmentId: profileData?.enrollmentId ?? '',
        department: profileData?.department ?? '',
        semester: profileData?.semester ?? '',
        bio: profileData?.bio ?? '',
        skills: profileData?.skills ?? [],
      })

      if (!profileData) {
        setEditing(false)
      }

      if (profileData && lockedStatuses.has(profileData.status ?? 'draft')) {
        setEditing(false)
      }
    } catch (error) {
      const nextError = classifyError(error)
      setLoadError(nextError)
      setHistory([])
    } finally {
      setLoading(false)
    }
  }, [reset])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadProfile()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [loadProfile])

  useEffect(() => {
    if (profile && isLocked) {
      setEditing(false)
    }
  }, [isLocked, profile])

  const addSkill = () => {
    const nextSkill = skillDraft.trim()

    if (!nextSkill) {
      return
    }

    const nextSkills = Array.from(new Set([...(skills ?? []), nextSkill]))
    setValue('skills', nextSkills, { shouldDirty: true, shouldValidate: true })
    setSkillDraft('')
  }

  const removeSkill = (skillToRemove) => {
    const nextSkills = (skills ?? []).filter((skill) => skill !== skillToRemove)
    setValue('skills', nextSkills, { shouldDirty: true, shouldValidate: true })
  }

  const handleSave = handleSubmit(async (values) => {
    setSaving(true)
    setActionError(null)

    try {
      const payload = {
        enrollmentId: values.enrollmentId,
        department: values.department,
        semester: values.semester,
        bio: values.bio,
        skills: values.skills ?? [],
      }

      const response = profile ? await updateProfile(payload) : await createProfile(payload)
      const nextProfile = response?.data ?? null

      toast.success(profile ? 'Profile saved successfully.' : 'Profile created successfully.')
      setProfile(nextProfile)
      reset({
        enrollmentId: nextProfile?.enrollmentId ?? '',
        department: nextProfile?.department ?? '',
        semester: nextProfile?.semester ?? '',
        bio: nextProfile?.bio ?? '',
        skills: nextProfile?.skills ?? [],
      })
      setEditing(false)
      await loadProfile()
    } catch (error) {
      const nextError = classifyError(error)
      setActionError(nextError)
      toast.error(nextError.message)
    } finally {
      setSaving(false)
    }
  })

  const handleResumeSave = async (extractedSkills) => {
    const skillNames = Array.isArray(extractedSkills)
      ? extractedSkills.map((skill) => skill?.skillName ?? skill?.skill ?? '').filter(Boolean)
      : []

    if (!skillNames.length) {
      throw new Error('No skills were extracted.')
    }

    const nextSkills = Array.from(new Set([...(skills ?? []), ...skillNames]))
    setValue('skills', nextSkills, { shouldDirty: true, shouldValidate: true })
    setSkillDraft('')

    if (!editing) {
      setEditing(true)
    }
  }

  const handleSubmitForReview = async () => {
    setSubmitting(true)
    setActionError(null)

    try {
      await submitProfile()
      toast.success('Profile submitted for review.')
      await loadProfile()
    } catch (error) {
      const nextError = classifyError(error)
      setActionError(nextError)
      toast.error(nextError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartCreate = () => {
    setActionError(null)
    setEditing(true)
    reset(defaultValues)
  }

  const handleCancel = () => {
    setActionError(null)
    if (profile) {
      reset({
        enrollmentId: profile.enrollmentId ?? '',
        department: profile.department ?? '',
        semester: profile.semester ?? '',
        bio: profile.bio ?? '',
        skills: profile.skills ?? [],
      })
    } else {
      reset(defaultValues)
    }

    setSkillDraft('')
    setEditing(false)
  }

  if (loading) {
    return <Loader label="Loading profile..." />
  }

  if (loadError?.type === 'permission') {
    return (
      <div className="py-8">
        <AlertBanner
          type="permission"
          title="Permission denied"
          message={loadError.message ?? 'You do not have access to this profile.'}
        />
      </div>
    )
  }

  if (loadError?.type === 'server') {
    return (
      <div className="py-8">
        <ErrorMessage message={loadError.message} code="PROFILE" onRetry={loadProfile} />
      </div>
    )
  }

  if (!showWorkspace && !profile) {
    return (
      <section className="space-y-6">
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Profile</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Student Profile</h1>
          <p className="mt-2 text-sm text-slate-600">
            Create your verified student profile to unlock review and submission workflows.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="button" onClick={handleStartCreate}>
              <UserRoundPlus className="h-4 w-4" />
              Create profile
            </Button>
            <Button type="button" variant="secondary" onClick={loadProfile}>
              <History className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </section>
    )
  }

  const formTitle = profile ? 'Student Profile' : 'Create Profile'
  const primaryActionLabel = profile ? 'Save changes' : 'Create profile'

  return (
    <section className="space-y-6">
      <ResumeUploader onSaveToProfile={handleResumeSave} />

      <div className="flex flex-col gap-4 rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Profile</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Student Profile</h1>
          <p className="mt-2 text-sm text-slate-600">Manage your profile, review status, and submission history.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={profile?.status} />
          {showSubmitButton ? (
            <Button type="button" variant="success" onClick={handleSubmitForReview} loading={submitting}>
              <Send className="h-4 w-4" />
              Submit for review
            </Button>
          ) : null}
          {canEdit ? (
            !editing ? (
              <Button type="button" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            ) : (
              <>
                <Button type="button" variant="secondary" onClick={handleCancel} disabled={saving}>
                  Cancel
                </Button>
                <Button type="button" loading={saving} onClick={handleSave}>
                  <Check className="h-4 w-4" />
                  {primaryActionLabel}
                </Button>
              </>
            )
          ) : (
            <span className="text-sm font-medium text-slate-500">Profile is locked for editing</span>
          )}
        </div>
      </div>

      {actionError ? (
        <AlertBanner
          type={actionError.type}
          title={
            actionError.type === 'validation'
              ? 'Please review the form'
              : actionError.type === 'permission'
                ? 'Permission denied'
                : 'Unable to save changes'
          }
          message={actionError.message}
        />
      ) : null}

      {profile?.status === 'rejected' && profile?.reviewerComments ? (
        <div className="rounded-[1.75rem] border border-rose-200 bg-rose-50/90 p-5 text-rose-900 shadow-sm">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-rose-500">Reviewer comments</p>
              <p className="mt-2 text-sm leading-6 text-rose-800">{profile.reviewerComments}</p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
        <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-28 w-28 items-center justify-center rounded-full bg-slate-950 text-3xl font-semibold text-white shadow-lg shadow-slate-950/20">
              {initials}
            </div>
            <div className="mt-4">
              <h2 className="text-2xl font-semibold text-slate-950">{profile?.fullName ?? 'New Profile'}</h2>
              <p className="mt-1 text-sm text-slate-600">{profile?.email ?? 'No email attached yet'}</p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-5"
              onClick={() => toast('Avatar upload is not connected yet.')}
            >
              <Camera className="h-4 w-4" />
              Upload Avatar
            </Button>
          </div>

          <div className="mt-6 space-y-3 rounded-3xl bg-slate-50 p-5 text-sm text-slate-600">
            <p className="flex items-center justify-between gap-4">
              <span className="font-semibold text-slate-900">Status</span>
              <StatusBadge status={profile?.status} />
            </p>
            <p>
              <span className="font-semibold text-slate-900">Enrollment ID:</span>{' '}
              {profile?.enrollmentId || '--'}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Department:</span> {profile?.department || '--'}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Semester:</span> {profile?.semester || '--'}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Submitted:</span>{' '}
              {formatDate(profile?.submittedAt)}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Reviewed:</span> {formatDate(profile?.reviewedAt)}
            </p>
          </div>

          <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">
              <ClipboardList className="h-4 w-4" />
              Bio
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-700">{profile?.bio || 'No bio provided yet.'}</p>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <form className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">{formTitle}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {profile ? 'Update your information before submitting it for review.' : 'Fill out the form to create your profile.'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                {isLocked ? <Clock3 className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                {isLocked ? 'Locked' : 'Editable'}
              </div>
            </div>

            <Input
              label="Enrollment ID"
              required
              register={register}
              name="enrollmentId"
              validation={{
                required: 'Enrollment ID is required',
                minLength: { value: 3, message: 'Enrollment ID must be at least 3 characters' },
              }}
              error={errors.enrollmentId?.message}
              disabled={!editing || isLocked}
            />

            <Input
              label="Department"
              required
              register={register}
              name="department"
              validation={{
                required: 'Department is required',
                minLength: { value: 2, message: 'Department must be at least 2 characters' },
              }}
              error={errors.department?.message}
              disabled={!editing || isLocked}
            />

            <Input
              label="Semester"
              required
              register={register}
              name="semester"
              validation={{
                required: 'Semester is required',
                minLength: { value: 1, message: 'Semester is required' },
              }}
              error={errors.semester?.message}
              disabled={!editing || isLocked}
            />

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700" htmlFor="bio">
                Bio <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="bio"
                className="min-h-32 w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-100"
                placeholder="Tell us a bit about yourself"
                disabled={!editing || isLocked}
                {...register('bio', {
                  required: 'Bio is required',
                  minLength: {
                    value: 20,
                    message: 'Bio must be at least 20 characters',
                  },
                })}
              />
              {errors.bio ? <p className="text-sm text-rose-600">{errors.bio.message}</p> : null}
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">Skills</label>
              <div className="flex flex-wrap gap-2">
                {(skills ?? []).map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-3 py-1.5 text-sm font-medium text-white"
                  >
                    {skill}
                    {editing && !isLocked ? (
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    ) : null}
                  </span>
                ))}
              </div>

              {editing && !isLocked ? (
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a skill tag"
                    value={skillDraft}
                    onChange={(event) => setSkillDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addSkill()
                      }
                    }}
                  />
                  <Button type="button" variant="secondary" onClick={addSkill}>
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              ) : null}

              <input type="hidden" {...register('skills')} />
            </div>
          </form>
        </div>
      </div>

      {profile ? (
        <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">
            <History className="h-4 w-4" />
            Profile History
          </div>
          <div className="mt-4 space-y-3">
            {history.length ? (
              history.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-semibold text-slate-950">{entry.action}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
                      {formatDate(entry.timestamp)}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    {entry.changes?.after?.status
                      ? `Status changed to ${entry.changes.after.status}.`
                      : 'Profile details changed.'}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5 text-sm text-slate-600">
                No profile history yet.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  )
}
