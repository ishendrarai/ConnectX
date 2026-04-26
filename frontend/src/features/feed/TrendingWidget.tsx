import React, { useEffect, useState, useCallback } from 'react'
import { TrendingUp, ChevronRight, RefreshCw, Search, X, Loader } from 'lucide-react'
import { discoverApi } from '../../api'
import type { TrendingTopic } from '../../types'

// Seed colours for trending items
const TOPIC_COLOURS = [
  { bg: '#ede9ff', text: '#6441ff' },
  { bg: '#ecfdf5', text: '#10b981' },
  { bg: '#fef3c7', text: '#d97706' },
  { bg: '#fce7f3', text: '#db2777' },
  { bg: '#dbeafe', text: '#2563eb' },
]

interface SearchResult { posts: { content: string; _id?: string }[]; users: { name: string; username: string }[] }

export const TrendingWidget: React.FC = () => {
  const [trending, setTrending]     = useState<TrendingTopic[]>([])
  const [loading, setLoading]       = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeQuery, setActiveQuery]   = useState<string | null>(null)
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null)
  const [searching, setSearching]   = useState(false)
  const [expanded, setExpanded]     = useState(false)

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true)
    try {
      const res = await discoverApi.trending()
      setTrending(res.data.data.trending)
    } catch { /* silent */ }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handleTopicClick = async (topic: string) => {
    if (activeQuery === topic) { setActiveQuery(null); setSearchResults(null); return }
    setActiveQuery(topic)
    setSearching(true)
    try {
      const res = await discoverApi.search(topic)
      setSearchResults(res.data.data as SearchResult)
    } catch { setSearchResults(null) }
    finally { setSearching(false) }
  }

  const postCountLabel = (raw: string) => {
    // raw is like "2 posts" or "1 posts" — fix singular
    return raw.replace(/^(\d+)\s*posts?/, (_, n) =>
      `${n} ${Number(n) === 1 ? 'post' : 'posts'}`
    )
  }

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2">
          <TrendingUp size={15} style={{ color: 'var(--brand)' }} />
          <h3 className="font-display font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Trending for you</h3>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-[var(--bg-tertiary)]"
          style={{ color: 'var(--text-muted)' }}
          title="Refresh trending"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="p-3 flex flex-col gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse px-2 py-2.5 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
              <div className="h-2 w-16 rounded mb-1.5" style={{ background: 'var(--bg-tertiary)' }} />
              <div className="h-3 w-28 rounded mb-1" style={{ background: 'var(--bg-tertiary)' }} />
              <div className="h-2 w-12 rounded" style={{ background: 'var(--bg-tertiary)' }} />
            </div>
          ))}
        </div>
      )}

      {/* Topics list */}
      {!loading && (
        <div className="flex flex-col divide-y" style={{ '--tw-divide-opacity': 1 } as React.CSSProperties}>
          {trending.length === 0 && (
            <p className="px-4 py-6 text-xs text-center" style={{ color: 'var(--text-muted)' }}>
              No trending topics yet. Start posting!
            </p>
          )}
          {(expanded ? trending : trending.slice(0, 3)).map((item, i) => {
            const colour = TOPIC_COLOURS[i % TOPIC_COLOURS.length]
            const isActive = activeQuery === item.topic
            return (
              <div key={i}>
                <button
                  onClick={() => handleTopicClick(item.topic)}
                  className="flex items-center justify-between w-full px-4 py-3 transition-all duration-150 text-left group"
                  style={{
                    background: isActive ? colour.bg : 'transparent',
                  }}
                  onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--bg-secondary)' }}
                  onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      {item.category}
                    </p>
                    <p
                      className="text-sm font-bold truncate"
                      style={{ color: isActive ? colour.text : 'var(--text-primary)' }}
                    >
                      {item.topic}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {postCountLabel(item.postCount)}
                    </p>
                  </div>
                  <div className="flex-shrink-0 ml-2">
                    {isActive
                      ? <X size={14} style={{ color: colour.text }} />
                      : <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--text-muted)' }} />
                    }
                  </div>
                </button>

                {/* Inline search results panel */}
                {isActive && (
                  <div className="border-t" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                    {searching ? (
                      <div className="flex items-center justify-center gap-2 py-4">
                        <Loader size={14} className="animate-spin" style={{ color: 'var(--brand)' }} />
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Searching…</span>
                      </div>
                    ) : searchResults ? (
                      <div className="px-4 py-3">
                        {/* Matched posts */}
                        {searchResults.posts && searchResults.posts.length > 0 ? (
                          <div className="flex flex-col gap-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                              Posts mentioning {item.topic}
                            </p>
                            {searchResults.posts.slice(0, 3).map((p, j) => (
                              <div
                                key={j}
                                className="px-3 py-2 rounded-lg text-xs leading-relaxed"
                                style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                              >
                                {String(p.content ?? '').slice(0, 120)}{String(p.content ?? '').length > 120 ? '…' : ''}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 py-2">
                            <Search size={13} style={{ color: 'var(--text-muted)' }} />
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No posts found for {item.topic}</p>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Show all trends link */}
      {!loading && trending.length > 3 && (
        <div className="px-4 py-2.5 border-t" style={{ borderColor: 'var(--border)' }}>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs font-medium w-full text-left transition-colors hover:underline"
            style={{ color: 'var(--brand)' }}
          >
            {expanded ? 'Show fewer trends ↑' : 'Show more trends →'}
          </button>
        </div>
      )}
    </div>
  )
}
