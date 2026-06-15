import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import {
  deleteNotification,
  getNotifications,
  markAllAsRead,
  markAsRead,
} from '../../services/notificationService.js'
import { formatDate } from '../../utils/helpers.js'

const filterOptions = ['All', 'Unread', 'Read']
const PAGE_SIZE = 5

export default function Notifications() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 1, hasNext: false, hasPrev: false })
  const readParam = searchParams.get('read') ?? ''
  const [filterInput, setFilterInput] = useState(readParam === 'true' ? 'Read' : readParam === 'false' ? 'Unread' : 'All')

  const page = Number(searchParams.get('page') ?? 1)
  const limit = Number(searchParams.get('limit') ?? PAGE_SIZE)
  const read = readParam
  const filter = read === 'true' ? 'Read' : read === 'false' ? 'Unread' : 'All'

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

  const loadNotifications = async (nextPage = page, nextFilter = filter) => {
    setLoading(true)
    setError('')

    try {
      const read =
        nextFilter === 'Unread' ? false : nextFilter === 'Read' ? true : undefined

      const response = await getNotifications({
        page: nextPage,
        limit,
        read,
      })

      setNotifications(response?.data ?? [])
      setPagination(
        response?.pagination ?? {
          page: nextPage,
          limit,
          total: 0,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
      )
    } catch (requestError) {
      setError(requestError?.message ?? 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadNotifications(page, filter)
  }, [filter, limit, page])

  const paginatedNotifications = useMemo(() => notifications, [notifications])

  useEffect(() => {
    setFilterInput(filter)
  }, [filter])

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead()
      toast.success('All notifications marked as read.')
      await loadNotifications(page, filter)
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update notifications.')
    }
  }

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id)
      await loadNotifications(page, filter)
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to update notification.')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this notification?')) {
      return
    }

    try {
      await deleteNotification(id)
      toast.success('Notification deleted.')

      const nextPage =
        paginatedNotifications.length === 1 && page > 1 ? page - 1 : page
      await loadNotifications(nextPage, filter)
    } catch (requestError) {
      toast.error(requestError?.message ?? 'Unable to delete notification.')
    }
  }

  if (loading) {
    return <Loader label="Loading notifications..." />
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorMessage message={error} code="NOTIFY" onRetry={() => loadNotifications(page, filter)} />
      </div>
    )
  }

  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">Notifications</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">All notifications</h1>
            <p className="mt-2 text-sm text-slate-600">
              {pagination.total} total notifications
            </p>
          </div>

          <Button type="button" variant="secondary" onClick={handleMarkAllRead}>
            Mark all as read
          </Button>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-[220px_1fr]">
          <select
            value={filterInput}
            onChange={(event) => {
              const nextValue = event.target.value
              setFilterInput(nextValue)
              updateParams({
                read: nextValue === 'All' ? '' : nextValue === 'Unread' ? 'false' : 'true',
                page: 1,
              })
            }}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900"
          >
            {filterOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Persisted in the URL: <span className="font-medium text-slate-900">{window.location.search || '?'}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {paginatedNotifications.length > 0 ? (
          paginatedNotifications.map((notification) => (
            <article
              key={notification.id}
              className="rounded-[1.5rem] border border-white/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-950">{notification.title}</h2>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                      {notification.read ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-7 text-slate-600">{notification.message}</p>
                  <p className="mt-2 text-xs text-slate-500">{formatDate(notification.createdAt)}</p>
                  {notification.link ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Destination: <span className="font-medium text-slate-700">{notification.link}</span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  {!notification.read ? (
                    <Button type="button" size="sm" variant="secondary" onClick={() => handleMarkRead(notification.id)}>
                      Mark read
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="danger" onClick={() => handleDelete(notification.id)}>
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white/70 p-8 text-center">
            <p className="text-lg font-semibold text-slate-950">No notifications found</p>
            <p className="mt-2 text-sm text-slate-600">Try a different filter or wait for new alerts.</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between rounded-[1.5rem] border border-white/70 bg-white/80 px-4 py-3 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!pagination.hasPrev}
          onClick={() => updateParams({ page: Math.max(1, page - 1) })}
        >
          Previous
        </Button>
        <span className="text-sm text-slate-600">
          Page {pagination.page} of {pagination.pages}
        </span>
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
    </section>
  )
}
