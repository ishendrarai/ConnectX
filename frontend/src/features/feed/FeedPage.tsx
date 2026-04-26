import React, { useState, useEffect, useCallback, useRef } from 'react'
import { RefreshCw, Loader, PenSquare } from 'lucide-react'
import { PostCard } from './PostCard'
import { TrendingWidget } from './TrendingWidget'
import { WhoToFollowWidget } from './WhoToFollowWidget'
import { postApi } from '../../api'
import { useUIStore } from '../../store/uiStore'
import type { Post } from '../../types'
import { onNewPost } from '../../api/socket'
import { POST_PUBLISHED_EVENT } from '../posts/PostModal'
import { LegalModal } from '../../components/ui/LegalModal'

type FeedTab = 'following' | 'for-you'

function normalisePost(raw: Record<string, unknown>): Post {
  const author = (raw.author ?? {}) as Record<string, unknown>
  return {
    id:          String(raw.id ?? raw._id ?? ''),
    content:     String(raw.content ?? ''),
    images:      (raw.images as string[]) ?? [],
    createdAt:   String(raw.createdAt ?? ''),
    timeAgo:     String(raw.timeAgo ?? 'now'),
    likes:       Number(raw.likes ?? 0),
    comments:    Number(raw.comments ?? 0),
    shares:      Number(raw.shares ?? 0),
    isLiked:     Boolean(raw.isLiked),
    isBookmarked:Boolean(raw.isBookmarked),
    author: {
      id:       String(author.id ?? author._id ?? ''),
      name:     String(author.name ?? ''),
      username: String(author.username ?? ''),
      avatar:   String(author.avatar ?? ''),
      following:Number(author.followingCount ?? author.following ?? 0),
      followers:Number(author.followersCount ?? author.followers ?? 0),
      posts:    Number(author.postCount ?? author.postsCount ?? author.posts ?? 0),
      isOnline: Boolean(author.isOnline),
    },
  }
}

export const FeedPage: React.FC = () => {
  const [activeTab, setActiveTab]             = useState<FeedTab>('for-you')
  const [posts, setPosts]                     = useState<Post[]>([])
  const [nextCursor, setNextCursor]           = useState<string | null>(null)
  const [loading, setLoading]                 = useState(true)
  const [loadingMore, setLoadingMore]         = useState(false)
  const [newPostsAvailable, setNewPostsAvailable] = useState(false)
  const [error, setError]                     = useState('')
  const [legalModal, setLegalModal]           = useState<'terms' | 'privacy' | 'cookies' | null>(null)
  const loaderRef = useRef<HTMLDivElement>(null)
  const { openPostModal } = useUIStore()

  const fetchFeed = useCallback(async (tab: FeedTab, cursor?: string) => {
    if (cursor) setLoadingMore(true); else setLoading(true)
    setError('')
    try {
      const res = await postApi.getFeed({ type: tab, cursor, limit: 10 })
      const { posts: newPosts, nextCursor: nc } = res.data.data
      setPosts((prev) => cursor ? [...prev, ...newPosts] : newPosts)
      setNextCursor(nc)
    } catch {
      setError('Failed to load feed. Please try again.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  // Initial load & tab changes
  useEffect(() => {
    setPosts([])
    setNextCursor(null)
    fetchFeed(activeTab)
  }, [activeTab, fetchFeed])

  // Real-time new post via Socket.io
  useEffect(() => {
    const unsub = onNewPost(() => setNewPostsAvailable(true))
    return unsub
  }, [])

  // New post from THIS user's modal — prepend immediately
  useEffect(() => {
    const handler = (e: Event) => {
      const post = (e as CustomEvent).detail as Record<string, unknown>
      const normalised = normalisePost(post)
      setPosts((prev) => [normalised, ...prev])
    }
    window.addEventListener(POST_PUBLISHED_EVENT, handler)
    return () => window.removeEventListener(POST_PUBLISHED_EVENT, handler)
  }, [])

  // Infinite scroll
  useEffect(() => {
    const el = loaderRef.current
    if (!el || !nextCursor) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextCursor && !loadingMore) {
          fetchFeed(activeTab, nextCursor)
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [nextCursor, loadingMore, activeTab, fetchFeed])

  const handleRefresh = () => {
    setNewPostsAvailable(false)
    setPosts([])
    setNextCursor(null)
    fetchFeed(activeTab)
  }

  const handlePostDeleted = (id: string) => setPosts((prev) => prev.filter((p) => p.id !== id))

  return (
    <div className="flex gap-6 px-6 py-6 max-w-[1100px] mx-auto">
      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h1 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>Home Feed</h1>
          <div className="flex items-center gap-3">
            {/* Mobile create-post button (visible when Topbar doesn't have one) */}
            <button
              onClick={openPostModal}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold btn-primary"
            >
              <PenSquare size={15} />
              <span className="hidden sm:inline">Create post</span>
            </button>
            <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
              {(['for-you', 'following'] as FeedTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all duration-150"
                  style={activeTab === tab
                    ? { background: 'var(--bg-primary)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-sm)' }
                    : { color: 'var(--text-muted)' }}
                >
                  {tab === 'for-you' ? 'For You' : 'Following'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {newPostsAvailable && (
          <button
            onClick={handleRefresh}
            className="w-full flex items-center justify-center gap-2 py-2.5 mb-4 rounded-xl text-sm font-semibold transition-all duration-200"
            style={{ background: 'var(--brand)', color: '#fff' }}
          >
            <RefreshCw size={14} /> New Posts Available
          </button>
        )}

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca' }}>
            {error}
            <button className="ml-2 underline" onClick={() => fetchFeed(activeTab)}>Retry</button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card px-5 py-4 animate-pulse">
                <div className="flex gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)]" />
                  <div className="flex-1">
                    <div className="h-3 w-32 rounded bg-[var(--bg-tertiary)] mb-2" />
                    <div className="h-2 w-20 rounded bg-[var(--bg-tertiary)]" />
                  </div>
                </div>
                <div className="h-3 w-full rounded bg-[var(--bg-tertiary)] mb-2" />
                <div className="h-3 w-4/5 rounded bg-[var(--bg-tertiary)]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {posts.length === 0 ? (
              <div className="card px-5 py-16 text-center">
                <PenSquare size={32} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-muted)' }} />
                <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                  {activeTab === 'following'
                    ? 'Follow some people to see their posts here.'
                    : 'No posts yet. Be the first to post!'}
                </p>
                <button onClick={openPostModal} className="btn-primary mx-auto">
                  Create the first post
                </button>
              </div>
            ) : (
              posts.map((post) => <PostCard key={post.id} post={post} onDeleted={handlePostDeleted} />)
            )}
            <div ref={loaderRef} className="py-4 flex justify-center">
              {loadingMore && <Loader size={20} className="animate-spin" style={{ color: 'var(--brand)' }} />}
            </div>
          </div>
        )}
      </div>

      <aside className="w-[280px] flex-shrink-0 hidden lg:flex flex-col gap-4 sticky top-20 self-start">
        <TrendingWidget />
        <WhoToFollowWidget />

        {/* Footer links */}
        <div className="px-2 flex flex-wrap gap-x-2 gap-y-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {(['terms', 'privacy', 'cookies'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setLegalModal(key)}
              className="capitalize hover:underline transition-colors hover:text-[var(--brand)]"
            >
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
          <span>·</span>
          <span>© {new Date().getFullYear()} ConnectX Corp.</span>
        </div>
      </aside>

      {/* Terms of Service */}
      <LegalModal open={legalModal === 'terms'} onClose={() => setLegalModal(null)} title="Terms of Service">
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>1. Acceptance of Terms</h3>
        <p>By accessing or using ConnectX, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using or accessing this site.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>2. User Accounts</h3>
        <p>You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account. ConnectX reserves the right to terminate accounts, remove content, or cancel services at our discretion.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>3. Content Policy</h3>
        <p>Users may not post content that is illegal, harmful, threatening, abusive, harassing, defamatory, vulgar, obscene, or otherwise objectionable. ConnectX reserves the right to remove any content that violates these guidelines.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>4. Intellectual Property</h3>
        <p>The ConnectX service and its original content (excluding content provided by users) are and will remain the exclusive property of ConnectX Corp. Our trademarks may not be used in connection with any product or service without prior written consent.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>5. Limitation of Liability</h3>
        <p>In no event shall ConnectX Corp., its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages resulting from your use of the service.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>6. Changes to Terms</h3>
        <p>ConnectX reserves the right to modify these terms at any time. We will notify users of any significant changes via email or platform notification. Continued use of the platform after changes constitutes acceptance of the new terms.</p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Last updated: January 1, 2025</p>
      </LegalModal>

      {/* Privacy Policy */}
      <LegalModal open={legalModal === 'privacy'} onClose={() => setLegalModal(null)} title="Privacy Policy">
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Information We Collect</h3>
        <p>We collect information you provide directly (name, email, profile info), information we generate (activity logs, connection data), and information from third-party services if you connect them to your account.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>How We Use Your Data</h3>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>Personalise your feed and recommendations</li>
          <li>Send account notifications and product updates</li>
          <li>Improve platform safety and detect abuse</li>
          <li>Conduct analytics to improve our services</li>
          <li>Comply with legal obligations</li>
        </ul>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Data Sharing</h3>
        <p>We do not sell your personal data. We may share data with trusted service providers (e.g. hosting, analytics) strictly for platform operations. All providers are bound by confidentiality agreements.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Your Rights</h3>
        <p>You have the right to access, correct, or delete your personal data at any time from your account Settings page. You may also request a full data export by contacting our support team.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Data Retention</h3>
        <p>We retain your data for as long as your account is active. Upon deletion, personal data is permanently removed within 30 days, except where required by law.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Contact Us</h3>
        <p>For privacy inquiries: <span style={{ color: 'var(--brand)' }}>privacy@connectx.app</span></p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Last updated: January 1, 2025</p>
      </LegalModal>

      {/* Cookie Policy */}
      <LegalModal open={legalModal === 'cookies'} onClose={() => setLegalModal(null)} title="Cookie Policy">
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>What Are Cookies?</h3>
        <p>Cookies are small text files placed on your device when you visit ConnectX. They help us provide a personalised and secure experience.</p>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Cookies We Use</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr style={{ background: 'var(--bg-tertiary)' }}>
                <th className="text-left p-2 border" style={{ borderColor: 'var(--border)' }}>Name</th>
                <th className="text-left p-2 border" style={{ borderColor: 'var(--border)' }}>Purpose</th>
                <th className="text-left p-2 border" style={{ borderColor: 'var(--border)' }}>Duration</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['cx_session', 'Authentication session token', '7 days'],
                ['cx_prefs', 'Your notification and privacy preferences', 'Persistent'],
                ['cx_theme', 'Light/dark mode preference', 'Persistent'],
                ['_analytics', 'Anonymous usage analytics', '90 days'],
              ].map(([name, purpose, duration]) => (
                <tr key={name}>
                  <td className="p-2 border font-mono" style={{ borderColor: 'var(--border)', color: 'var(--brand)' }}>{name}</td>
                  <td className="p-2 border" style={{ borderColor: 'var(--border)' }}>{purpose}</td>
                  <td className="p-2 border" style={{ borderColor: 'var(--border)' }}>{duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>Managing Cookies</h3>
        <p>You can control cookies through your browser settings. Disabling essential cookies may affect platform functionality. Non-essential cookies can be turned off without affecting core features.</p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Last updated: January 1, 2025</p>
      </LegalModal>
    </div>
  )
}
