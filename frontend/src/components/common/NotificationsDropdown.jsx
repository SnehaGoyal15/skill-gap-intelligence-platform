import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ROUTES } from '../../constants/routes.js'
import { getNotifications, getUnreadCount, markAsRead } from '../../services/notificationService.js'
import { truncateText } from '../../utils/helpers.js'

function typeStyles(type) {
  const styles = {
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-rose-100 text-rose-700',
    info: 'bg-slate-100 text-slate-700',
  }

  return styles[type] ?? styles.info
}

export default function NotificationsDropdown() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const loadUnreadCount = async () => {
    const response = await getUnreadCount()
    setUnreadCount(Number(response?.data ?? 0))
  }

  const loadNotifications = async () => {
    const response = await getNotifications({ limit: 5, page: 1 })
    setNotifications(response?.data ?? [])
    await loadUnreadCount()
  }

  useEffect(() => {
    void loadUnreadCount()

    const intervalId = window.setInterval(() => {
      void loadUnreadCount()
    }, 30000)

    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (!open) {
      return
    }

    void loadNotifications()
  }, [open])

  const recentNotifications = useMemo(() => notifications.slice(0, 5), [notifications])

  const handleClick = async (notification) => {
    try {
      if (!notification.read) {
        await markAsRead(notification.id)
        await loadUnreadCount()
      }

      const targetPath = notification.link || ROUTES.NOTIFICATIONS
      setOpen(false)
      navigate(targetPath)
    } catch (_error) {
      setOpen(false)
      navigate(notification.link || ROUTES.NOTIFICATIONS)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-slate-300"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 mt-3 w-96 overflow-hidden rounded-[1.75rem] border border-white/70 bg-white p-2 shadow-[0_30px_80px_rgba(15,23,42,0.16)]">
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-950">Notifications</p>
              <p className="text-xs text-slate-500">Recent activity</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {unreadCount} unread
            </span>
          </div>

          <div className="max-h-96 overflow-auto">
            {recentNotifications.length > 0 ? (
              recentNotifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleClick(notification)}
                  className={[
                    'w-full rounded-2xl px-4 py-3 text-left transition hover:bg-slate-50',
                    notification.read ? 'opacity-80' : 'bg-slate-50',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-950">{notification.title}</span>
                        {!notification.read ? (
                          <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            New
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{truncateText(notification.message, 70)}</p>
                      <p className="mt-2 text-xs text-slate-500">
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    <span
                      className={['rounded-full px-2 py-1 text-[10px] font-semibold', typeStyles(notification.type)].join(' ')}
                    >
                      {notification.read ? 'Read' : 'Unread'}
                    </span>
                  </div>
                </button>
              ))
            ) : (
              <div className="px-4 py-10 text-center text-sm text-slate-500">No notifications.</div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"
            >
              <CheckCheck className="h-4 w-4" />
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate(ROUTES.NOTIFICATIONS)
              }}
              className="text-sm font-semibold text-slate-950 hover:underline"
            >
              View all
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

