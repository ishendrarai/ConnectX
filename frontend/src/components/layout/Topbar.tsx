import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Search, Sun, Moon, PlusSquare, X, User } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useAuthStore } from '../../store/authStore'
import { usePrefsStore } from '../../store/prefsStore'
import { Avatar } from '../ui/Avatar'
import { useNavigate } from 'react-router-dom'
import { discoverApi } from '../../api'
import type { User as UserType, Post } from '../../types'

interface SearchResults {
  users: UserType[]
  posts: Post[]
}

export const Topbar: React.FC = () => {
  const { isDark, toggleTheme, openPostModal } = useUIStore()
  const { user } = useAuthStore()
  const { privacy } = usePrefsStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [searching, setSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounced search
  const runSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) { setResults(null); setShowResults(false); return }
    setSearching(true)
    try {
      const res = await discoverApi.search(q.trim())
      setResults(res.data.data as SearchResults)
      setShowResults(true)
    } catch {
      setResults(null)
    } finally {
      setSearching(false)
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => runSearch(query), 350)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query, runSearch])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const clear = () => { setQuery(''); setResults(null); setShowResults(false) }

  const hasResults = results && (results.users.length > 0 || results.posts.length > 0)

  return (
    <header className="fixed top-0 left-[200px] right-0 h-14 flex items-center px-6 gap-4 bg-[var(--bg-primary)] border-b border-[var(--border)] z-10">
      {/* Search */}
      <div ref={searchRef} className="flex-1 max-w-md relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          className="input-field pl-10 pr-8 py-2 h-9 text-sm"
          placeholder="Search ConnectX..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => hasResults && setShowResults(true)}
        />
        {query && (
          <button onClick={clear} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        )}

        {/* Results dropdown */}
        {showResults && (
          <div
            className="absolute top-11 left-0 right-0 rounded-xl shadow-lg border overflow-hidden z-50"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border)' }}
          >
            {searching && (
              <div className="py-4 flex justify-center">
                <div className="w-5 h-5 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {!searching && !hasResults && (
              <div className="py-5 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No results for "{query}"
              </div>
            )}

            {!searching && results && results.users.length > 0 && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>People</p>
                {results.users.slice(0, 3).map((u) => (
                  <button
                    key={u.id}
                    onClick={() => { navigate(`/profile/${u.username}`); clear() }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-[var(--bg-secondary)] transition-colors text-left"
                  >
                    <Avatar src={u.avatar} name={u.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{u.name}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>@{u.username}</p>
                    </div>
                    <User size={14} className="ml-auto flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
                  </button>
                ))}
              </div>
            )}

            {!searching && results && results.posts.length > 0 && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Posts</p>
                {results.posts.slice(0, 3).map((p, i) => (
                  <div key={i} className="px-4 py-2.5 hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer">
                    <p className="text-sm truncate" style={{ color: 'var(--text-primary)' }}>{(p as Record<string, unknown>).content as string}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      by @{(p as Record<string, unknown>).author ? ((p as Record<string, unknown>).author as Record<string, unknown>).username as string : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t px-4 py-2.5" style={{ borderColor: 'var(--border)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Press <kbd className="px-1.5 py-0.5 rounded text-xs mx-0.5" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>Enter</kbd>
                to search all results
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 ml-auto">
        <button onClick={toggleTheme} className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bg-tertiary)] transition-colors" style={{ color: 'var(--text-secondary)' }}>
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button onClick={openPostModal} className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bg-tertiary)] transition-colors" style={{ color: 'var(--text-secondary)' }}>
          <PlusSquare size={17} />
        </button>
        <button onClick={openPostModal} className="btn-primary text-sm">Post</button>
        {user && (
          <button onClick={() => navigate('/profile')} className="cursor-pointer">
            <Avatar src={user.avatar} name={user.name} size="sm" isOnline={privacy.showOnlineStatus} />
          </button>
        )}
      </div>
    </header>
  )
}
