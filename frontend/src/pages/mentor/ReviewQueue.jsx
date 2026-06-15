import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock3,
  FileText,
  Image as ImageIcon,
  MessageSquareText,
  XCircle,
} from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { getAllSkills, getPendingSkills, verifySkill } from '../../services/skillService.js'

function normalizeStatus(value) {
  return String(value ?? '').trim().toLowerCase()
}

function getStatusClass(status) {
  switch (normalizeStatus(status)) {
    case 'verified':
      return 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200'
    case 'rejected':
      return 'bg-rose-100 text-rose-800 ring-1 ring-rose-200'
    default:
      return 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'
  }
}

function getFileName(fileUrl = '') {
  if (!fileUrl) {
    return 'No file'
  }

  try {
    return new URL(fileUrl).pathname.split('/').pop() ?? fileUrl
  } catch (_error) {
    return fileUrl.split('/').pop() ?? fileUrl
  }
}

function isImage(fileUrl = '') {
  return /\.(png|jpg|jpeg|gif|webp)$/i.test(fileUrl)
}

function isPdf(fileUrl = '') {
  return /\.pdf$/i.test(fileUrl)
}

export default function ReviewQueue() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [pending, setPending] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [comments, setComments] = useState({})
  const [submittingId, setSubmittingId] = useState(null)
  const [pendingPagination, setPendingPagination] = useState({
    page: Number(searchParams.get('pendingPage') ?? 1),
    limit: Number(searchParams.get('limit') ?? 5),
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  })
  const [historyPagination, setHistoryPagination] = useState({
    page: Number(searchParams.get('historyPage') ?? 1),
    limit: Number(searchParams.get('limit') ?? 5),
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  })

  const activeTab = searchParams.get('tab') ?? 'pending'
  const pendingPage = Number(searchParams.get('pendingPage') ?? 1)
  const historyPage = Number(searchParams.get('historyPage') ?? 1)
  const limit = Number(searchParams.get('limit') ?? 5)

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

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [pendingResponse, historyResponse] = await Promise.all([
        getPendingSkills({ page: pendingPage, limit }),
        getAllSkills({ status: 'verified,rejected', page: historyPage, limit }),
      ])

      setPending(Array.isArray(pendingResponse?.data) ? pendingResponse.data : [])
      setHistory(Array.isArray(historyResponse?.data) ? historyResponse.data : [])
      setPendingPagination(
        pendingResponse?.pagination ?? {
          page: pendingPage,
          limit,
          total: 0,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
      )
      setHistoryPagination(
        historyResponse?.pagination ?? {
          page: historyPage,
          limit,
          total: 0,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
      )
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load review queue.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData()
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [historyPage, limit, pendingPage])

  const pendingCount = pendingPagination.total
  const reviewedCount = historyPagination.total

  const handleReview = async (item, verificationStatus) => {
    const note = comments[item.id] ?? ''
    if (verificationStatus === 'rejected' && !note.trim()) {
      toast.error('Please add a review comment before rejecting.')
      return
    }

    const prompt = verificationStatus === 'verified' ? 'Approve this skill verification?' : 'Reject this skill verification?'
    if (!window.confirm(prompt)) {
      return
    }

    try {
      setSubmittingId(item.id)
      await verifySkill(item.id, {
        verificationStatus,
        verificationComment: note,
      })

      toast.success(verificationStatus === 'verified' ? 'Skill approved.' : 'Skill rejected.')
      setComments((value) => ({ ...value, [item.id]: '' }))
      await loadData()
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update verification.')
    } finally {
      setSubmittingId(null)
    }
  }

  if (loading) {
    return <Loader label="Loading review queue..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="REVIEW" onRetry={loadData} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <p className="text-sm text-slate-500">Pending count</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{pendingCount}</p>
        </div>
        <div className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <p className="text-sm text-slate-500">Reviewed records</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{reviewedCount}</p>
        </div>
      </div>

      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Mentor Review</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Review Queue</h1>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Approve or reject skill evidence, add a comment, and keep a history of every decision.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => updateParams({ tab: 'pending' })}
              className={[
                'rounded-full px-4 py-2 text-sm font-medium transition',
                activeTab === 'pending' ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600',
              ].join(' ')}
            >
              Pending
            </button>
            <button
              type="button"
              onClick={() => updateParams({ tab: 'history' })}
              className={[
                'rounded-full px-4 py-2 text-sm font-medium transition',
                activeTab === 'history' ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600',
              ].join(' ')}
            >
              History
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {(activeTab === 'pending' ? pending : history).length > 0 ? (
            (activeTab === 'pending' ? pending : history).map((item) => {
              const normalizedStatus = normalizeStatus(item.verificationStatus)

              return (
                <article key={item.id} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-xl font-semibold text-slate-950">{item.studentName || 'Student'}</h2>
                        <span
                          className={[
                            'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize',
                            getStatusClass(normalizedStatus),
                          ].join(' ')}
                        >
                          {normalizedStatus === 'verified' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : normalizedStatus === 'rejected' ? (
                            <XCircle className="h-3.5 w-3.5" />
                          ) : (
                            <Clock3 className="h-3.5 w-3.5" />
                          )}
                          {normalizedStatus || 'pending'}
                        </span>
                      </div>

                      <p className="text-sm text-slate-600">
                        Skill: <span className="font-medium text-slate-900">{item.skillName}</span>
                      </p>
                      <p className="text-sm text-slate-600">
                        Level: <span className="font-medium text-slate-900">{item.proficiencyLevel}</span>
                      </p>
                      <p className="text-sm text-slate-600">
                        Evidence type: <span className="font-medium text-slate-900">{item.evidenceType}</span>
                      </p>
                      {item.studentEmail ? (
                        <p className="text-sm text-slate-600">
                          Email: <span className="font-medium text-slate-900">{item.studentEmail}</span>
                        </p>
                      ) : null}

                      {item.fileUrl ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              {isImage(item.fileUrl) ? <ImageIcon className="h-4 w-4 text-slate-500" /> : <FileText className="h-4 w-4 text-slate-500" />}
                              <div>
                                <p className="text-sm font-semibold text-slate-950">Evidence file</p>
                                <p className="text-xs text-slate-500">{getFileName(item.fileUrl)}</p>
                              </div>
                            </div>
                            <a
                              href={item.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm font-semibold text-slate-950 underline decoration-slate-400 underline-offset-4"
                            >
                              Open
                            </a>
                          </div>

                          {isImage(item.fileUrl) ? (
                            <img
                              src={item.fileUrl}
                              alt={`${item.skillName} evidence preview`}
                              className="mt-3 h-56 w-full rounded-xl object-cover"
                            />
                          ) : isPdf(item.fileUrl) ? (
                            <iframe
                              src={item.fileUrl}
                              title={`${item.skillName} evidence preview`}
                              className="mt-3 h-56 w-full rounded-xl border border-slate-200"
                            />
                          ) : null}
                        </div>
                      ) : null}

                      {normalizedStatus === 'rejected' && item.verificationComment ? (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                          <div className="flex items-center gap-2 font-semibold">
                            <MessageSquareText className="h-4 w-4" />
                            Reviewer comment
                          </div>
                          <p className="mt-1 leading-6">{item.verificationComment}</p>
                        </div>
                      ) : null}

                      {normalizedStatus !== 'pending' ? (
                        <p className="text-xs text-slate-500">
                          Reviewed by {item.verifiedByName || 'reviewer'} on{' '}
                          {item.verifiedAt ? new Date(item.verifiedAt).toLocaleString() : 'recently'}
                        </p>
                      ) : null}
                    </div>

                    {activeTab === 'pending' ? (
                      <div className="w-full max-w-xl space-y-3 xl:w-[28rem]">
                        <textarea
                          rows={3}
                          value={comments[item.id] ?? ''}
                          onChange={(event) =>
                            setComments((value) => ({ ...value, [item.id]: event.target.value }))
                          }
                          placeholder="Add a review comment"
                          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="success"
                            loading={submittingId === item.id}
                            onClick={() => handleReview(item, 'verified')}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            loading={submittingId === item.id}
                            onClick={() => handleReview(item, 'rejected')}
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </article>
              )
            })
          ) : (
            <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
              <p className="text-lg font-semibold text-slate-950">No items available</p>
              <p className="mt-2 text-sm text-slate-600">There is nothing to review in this tab right now.</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            {activeTab === 'pending'
              ? `Page ${pendingPagination.page} of ${pendingPagination.pages} - ${pendingPagination.total} pending`
              : `Page ${historyPagination.page} of ${historyPagination.pages} - ${historyPagination.total} reviewed`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={activeTab === 'pending' ? !pendingPagination.hasPrev : !historyPagination.hasPrev}
              onClick={() =>
                updateParams({
                  [activeTab === 'pending' ? 'pendingPage' : 'historyPage']:
                    activeTab === 'pending'
                      ? Math.max(1, pendingPage - 1)
                      : Math.max(1, historyPage - 1),
                })
              }
            >
              Previous
            </Button>
            <div className="flex gap-2">
              {Array.from(
                { length: activeTab === 'pending' ? pendingPagination.pages : historyPagination.pages },
                (_, index) => index + 1,
              )
                .slice(
                  Math.max(0, (activeTab === 'pending' ? pendingPage : historyPage) - 3),
                  Math.min(
                    activeTab === 'pending' ? pendingPagination.pages : historyPagination.pages,
                    (activeTab === 'pending' ? pendingPage : historyPage) + 2,
                  ),
                )
                .map((pageNumber) => (
                  <Button
                    key={pageNumber}
                    type="button"
                    size="sm"
                    variant={pageNumber === (activeTab === 'pending' ? pendingPage : historyPage) ? 'primary' : 'secondary'}
                    onClick={() =>
                      updateParams({
                        [activeTab === 'pending' ? 'pendingPage' : 'historyPage']: pageNumber,
                      })
                    }
                  >
                    {pageNumber}
                  </Button>
                ))}
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={activeTab === 'pending' ? !pendingPagination.hasNext : !historyPagination.hasNext}
              onClick={() =>
                updateParams({
                  [activeTab === 'pending' ? 'pendingPage' : 'historyPage']:
                    activeTab === 'pending'
                      ? Math.min(pendingPagination.pages, pendingPage + 1)
                      : Math.min(historyPagination.pages, historyPage + 1),
                })
              }
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
