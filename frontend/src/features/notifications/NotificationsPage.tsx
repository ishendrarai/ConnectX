import React, { useState, useEffect } from 'react'
import { Heart, UserPlus, MessageCircle, Share2, AtSign, Bell, CheckCheck, Settings } from 'lucide-react'
import type { Notification } from '../../types'
import { Avatar } from '../../components/ui/Avatar'
import { notificationApi } from '../../api'
import { onNotification } from '../../api/socket'
import { usePrefsStore, playNotificationSound } from '../../store/prefsStore'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

const iconMap = {
  like:    { icon: Heart,         color: '#ef4444', bg: '#fef2f2' },
  follow:  { icon: UserPlus,      color: '#6441ff', bg: '#ede9ff' },
  comment: { icon: MessageCircle, color: '#3b82f6', bg: '#eff6ff' },
  share:   { icon: Share2,        color: '#10b981', bg: '#ecfdf5' },
  mention: { icon: AtSign,        color: '#f59e0b', bg: '#fffbeb' },
}

const NotificationItem: React.FC<{
  notification: Notification
  onMarkRead: (id: string) => void
}> = ({ notification, onMarkRead }) => {
  const navigate = useNavigate()
  const { icon: Icon, color, bg } = iconMap[notification.type]

  const handleClick = () => {
    if (!notification.read) {
      onMarkRead(notification.id)
    }
    
    // Navigate to the profile of the user who triggered the notification
    if (notification.user && notification.user.username) {
      navigate(`/profile/${notification.user.username}`)
    }
  }

  return (
    <div
      onClick={handleClick}
      className={clsx(
        'flex items-start gap-3 px-5 py-4 border-b border-[var(--border)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer',
        !notification.read && 'bg-[var(--brand-light)]'
      )}
    >
      <div className="relative flex-shrink-0">
        <Avatar src={notification.user.avatar} name={notification.user.name} size="md" />
        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: bg }}>
          <Icon size={11} style={{ color }} />
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>
          <span className="font-semibold">{notification.user.name}</span>{' '}
          <span style={{ color: 'var(--text-secondary)' }}>{notification.content}</span>
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{notification.timeAgo}</p>
      </div>
      {!notification.read && <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ background: 'var(--brand)' }} />}
    </div>
  )
}

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [loading, setLoading] = useState(true)
  const { notif } = usePrefsStore()
  const navigate = useNavigate()

  // Map notification type → pref key
  const typeAllowed = (type: Notification['type']): boolean => {
    if (type === 'like')    return notif.likes
    if (type === 'follow')  return notif.follows
    if (type === 'mention') return notif.mentions
    if (type === 'comment') return notif.comments
    return true // share & others always allowed
  }

  const loadNotifications = async () => {
    try {
      const res = await notificationApi.getAll(filter === 'unread')
      const { notifications: notifs, unreadCount: count } = res.data.data
      setNotifications(notifs.map(normaliseNotif))
      setUnreadCount(count)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }

  useEffect(() => { loadNotifications() }, [filter])

  // Real-time incoming
  useEffect(() => {
    const unsub = onNotification((raw) => {
      const n = normaliseNotif(raw as Record<string, unknown>)
      if (!typeAllowed(n.type)) return // respect prefs
      if (notif.sounds) playNotificationSound()
      setNotifications((prev) => [n, ...prev])
      setUnreadCount((c) => c + 1)
    })
    return unsub
  }, [notif])

  const markRead = async (id: string) => {
    await notificationApi.markRead(id)
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n))
    setUnreadCount((c) => Math.max(0, c - 1))
  }

  const markAllRead = async () => {
    await notificationApi.markAllRead()
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
  }

  // Apply preference filter on top of the all/unread filter
  const displayed = notifications
    .filter((n) => typeAllowed(n.type))
    .filter((n) => filter === 'unread' ? !n.read : true)

  return (
    <div className="max-w-[640px] mx-auto py-6 px-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-light)' }}>
            <Bell size={18} style={{ color: 'var(--brand)' }} />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>Notifications</h1>
            {unreadCount > 0 && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{unreadCount} unread</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[var(--bg-tertiary)] transition-colors" style={{ color: 'var(--brand)' }}>
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
          <button
            onClick={() => navigate('/settings', { state: { tab: 'notifications' } })}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[var(--bg-tertiary)] transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <Settings size={14} /> Preferences
          </button>
          <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
            {(['all', 'unread'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all duration-150"
                style={filter === f
                  ? { background: 'var(--bg-primary)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-sm)' }
                  : { color: 'var(--text-muted)' }}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-16 text-center"><div className="w-6 h-6 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin mx-auto" /></div>
        ) : displayed.length === 0 ? (
          <div className="py-16 text-center">
            <Bell size={32} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No notifications</p>
          </div>
        ) : (
          displayed.map((n) => <NotificationItem key={n.id} notification={n} onMarkRead={markRead} />)
        )}
      </div>
    </div>
  )
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}

function normaliseNotif(raw: Record<string, unknown>): Notification {
  const sender = (raw.sender ?? raw.user ?? {}) as Record<string, unknown>
  return {
    id:      String(raw.id ?? raw._id ?? ''),
    type:    (raw.type as Notification['type']) ?? 'like',
    user: {
      id:       String(sender.id ?? sender._id ?? ''),
      name:     String(sender.name ?? ''),
      username: String(sender.username ?? ''),
      avatar:   String(sender.avatar ?? ''),
      following: 0, followers: 0, posts: 0,
    },
    content: String(raw.content ?? ''),
    timeAgo: raw.createdAt ? timeAgo(String(raw.createdAt)) : '',
    read:    Boolean(raw.read),
  }
}
