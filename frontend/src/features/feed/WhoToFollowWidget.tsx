import React, { useEffect, useState } from 'react'
import { Users, UserCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { userApi } from '../../api'
import { Avatar } from '../../components/ui/Avatar'
import type { SuggestedUser } from '../../types'

function formatCount(n: number) {
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'K'
  return String(n)
}

export const WhoToFollowWidget: React.FC = () => {
  const [users, setUsers]   = useState<SuggestedUser[]>([])
  const [followed, setFollowed] = useState<Set<string>>(new Set())
  const [loading, setLoading]   = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const loadSuggestions = () => {
    userApi.getSuggestions()
      .then((res) => setUsers(res.data.data.users))
      .catch(() => {})
      .finally(() => {
        setLoading(false)
        setRefreshing(false)
      })
  }

  useEffect(() => {
    loadSuggestions()
  }, [])

  const handleRefresh = () => {
    setRefreshing(true)
    loadSuggestions()
  }

  const toggle = async (id: string) => {
    setLoadingId(id)
    const isFollowing = followed.has(id)
    // Optimistic update
    setFollowed((prev) => {
      const next = new Set(prev)
      isFollowing ? next.delete(id) : next.add(id)
      return next
    })
    try {
      if (isFollowing) await userApi.unfollow(id)
      else await userApi.follow(id)
    } catch {
      // Rollback
      setFollowed((prev) => {
        const next = new Set(prev)
        isFollowing ? next.add(id) : next.delete(id)
        return next
      })
    } finally { setLoadingId(null) }
  }

  if (!loading && !users.length) return null

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <Users size={15} style={{ color: 'var(--brand)' }} />
        <h3 className="font-display font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Who to follow</h3>
      </div>

      {/* Loading skeleton */}
      {(loading || refreshing) && (
        <div className="p-3 flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 animate-pulse">
              <div className="w-9 h-9 rounded-full flex-shrink-0" style={{ background: 'var(--bg-tertiary)' }} />
              <div className="flex-1">
                <div className="h-3 w-24 rounded mb-1.5" style={{ background: 'var(--bg-tertiary)' }} />
                <div className="h-2 w-16 rounded" style={{ background: 'var(--bg-tertiary)' }} />
              </div>
              <div className="h-7 w-16 rounded-lg" style={{ background: 'var(--bg-tertiary)' }} />
            </div>
          ))}
        </div>
      )}

      {/* User rows */}
      {!loading && !refreshing && (
        <div className="flex flex-col divide-y" style={{ '--tw-divide-opacity': 1 } as React.CSSProperties}>
          {users.map((user) => {
            const isFollowing = followed.has(user.id)
            const isLoading   = loadingId === user.id
            return (
              <div
                key={user.id}
                className="flex items-center gap-3 px-4 py-3 transition-colors"
                style={{ background: 'transparent' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <Link to={`/profile/${user.username}`} className="relative flex-shrink-0 group">
                  <Avatar src={user.avatar} name={user.name} size="sm" />
                  {isFollowing && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center"
                      style={{ background: '#10b981', border: '2px solid var(--bg-primary)' }}
                    >
                      <UserCheck size={8} color="#fff" />
                    </span>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link to={`/profile/${user.username}`} className="text-sm font-semibold truncate leading-tight hover:underline transition-all" style={{ color: 'var(--text-primary)' }}>
                      {user.name}
                    </Link>
                    {/* Mutual badge — shown if backend provides it */}
                    {(user as Record<string, unknown>).isMutual && (
                      <span
                        className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
                        style={{ background: 'var(--brand-light)', color: 'var(--brand)' }}
                      >
                        Mutual
                      </span>
                    )}
                  </div>
                  <Link to={`/profile/${user.username}`} className="text-xs truncate hover:underline transition-all" style={{ color: 'var(--text-muted)' }}>@{user.username}</Link>
                  {/* Follower count */}
                  {typeof (user as Record<string, unknown>).followers === 'number' && (
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {formatCount((user as Record<string, unknown>).followers as number)} followers
                    </p>
                  )}
                </div>

                <button
                  onClick={() => toggle(user.id)}
                  disabled={isLoading}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all duration-200 flex-shrink-0 min-w-[68px] flex items-center justify-center gap-1"
                  style={
                    isFollowing
                      ? { background: 'var(--bg-tertiary)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }
                      : { background: 'var(--brand)', borderColor: 'var(--brand)', color: '#fff' }
                  }
                >
                  {isLoading
                    ? <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    : isFollowing
                      ? 'Following'
                      : 'Follow'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Footer CTA */}
      {!loading && users.length > 0 && (
        <div className="px-4 py-2.5 border-t" style={{ borderColor: 'var(--border)' }}>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-xs font-medium w-full text-left hover:underline transition-colors disabled:opacity-50"
            style={{ color: 'var(--brand)' }}
          >
            Find more people to follow →
          </button>
        </div>
      )}
    </div>
  )
}
