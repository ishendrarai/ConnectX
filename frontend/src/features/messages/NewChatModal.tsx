import React, { useState, useEffect } from 'react'
import { X, Search, MessageSquarePlus } from 'lucide-react'
import { userApi } from '../../api'
import type { User } from '../../types'
import { Avatar } from '../../components/ui/Avatar'

interface Props {
  isOpen: boolean
  onClose: () => void
  onSelectUser: (user: User) => void
  myId: string
}

export const NewChatModal: React.FC<Props> = ({ isOpen, onClose, onSelectUser, myId }) => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const fetchUsers = async () => {
      setLoading(true)
      try {
        const [followersRes, followingRes] = await Promise.all([
          userApi.getFollowers(myId),
          userApi.getFollowing(myId)
        ])
        
        // Combine and deduplicate
        const map = new Map<string, User>()
        followersRes.data.data.users.forEach(u => map.set(u.id, u))
        followingRes.data.data.users.forEach(u => map.set(u.id, u))
        
        setUsers(Array.from(map.values()))
      } catch (err) {
        console.error('Failed to load users for new chat', err)
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  }, [isOpen, myId])

  if (!isOpen) return null

  const filtered = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.username.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-[400px] flex flex-col max-h-[80vh] animate-scale-in" style={{ background: 'var(--bg-primary)' }}>
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--brand-light)' }}>
              <MessageSquarePlus size={16} style={{ color: 'var(--brand)' }} />
            </div>
            <h2 className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>New Message</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[var(--bg-secondary)] transition-colors" style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-[var(--border)]">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search followers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[var(--bg-secondary)] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar min-h-[200px]">
          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="w-6 h-6 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              {search ? 'No users found matching your search.' : 'You have no followers or following yet.'}
            </div>
          ) : (
            filtered.map(u => (
              <button
                key={u.id}
                onClick={() => onSelectUser(u)}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--bg-secondary)] transition-colors text-left"
              >
                <Avatar src={u.avatar} name={u.name} size="md" isOnline={u.isOnline} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{u.name}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>@{u.username}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
