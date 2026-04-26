import React, { useEffect, useState } from 'react'
import { X, Lock } from 'lucide-react'
import { userApi } from '../../api'
import type { User } from '../../types'
import { Avatar } from '../../components/ui/Avatar'
import { Link } from 'react-router-dom'

interface FollowModalProps {
  type: 'followers' | 'following'
  userId: string
  isPrivate: boolean
  onClose: () => void
}

export const FollowModal: React.FC<FollowModalProps> = ({ type, userId, isPrivate, onClose }) => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isPrivate) {
      setLoading(false)
      return
    }
    const load = async () => {
      try {
        const res = type === 'followers'
          ? await userApi.getFollowers(userId)
          : await userApi.getFollowing(userId)
        // Wait, userApi doesn't have getFollowers/getFollowing typed in index.ts yet!
        // I'll need to add them.
        setUsers((res as any).data.data.users)
      } catch {
        // Handle error
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [type, userId, isPrivate])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm max-h-[75vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden"
        style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
          <h2 className="font-display font-bold text-lg capitalize" style={{ color: 'var(--text-primary)' }}>
            {type}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors hover:bg-[var(--bg-tertiary)]"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-2">
          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="w-6 h-6 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : isPrivate ? (
            <div className="py-12 px-6 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                <Lock size={20} />
              </div>
              <p className="font-semibold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>This account is private</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Follow this account to see their {type}.</p>
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No {type} yet.</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {users.map((u) => (
                <Link
                  key={u.id}
                  to={`/profile/${u.username}`}
                  onClick={onClose}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors hover:bg-[var(--bg-secondary)]"
                >
                  <Avatar src={u.avatar} name={u.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate leading-tight" style={{ color: 'var(--text-primary)' }}>{u.name}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>@{u.username}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
