import React, { useState, useEffect } from 'react'
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Trash2, Check, BarChart2, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Post } from '../../types'
import { Avatar } from '../../components/ui/Avatar'
import { postApi, commentApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import clsx from 'clsx'

interface PostCardProps {
  post: Post
  onDeleted?: (id: string) => void
}

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k'
  return String(n)
}

// ── Poll parser ───────────────────────────────────────────────────────────────
interface ParsedContent {
  text: string
  poll: { options: string[]; label: string } | null
}

function parsePoll(raw: string): ParsedContent {
  // Match "📊 Poll:\n1. ...\n2. ..." pattern
  const pollRegex = /📊\s*Poll:\n((?:\d+\.\s*.+\n?)+)/
  const match = raw.match(pollRegex)
  if (!match) return { text: raw, poll: null }

  const optionLines = match[1].trim().split('\n')
  const options = optionLines
    .map((l) => l.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean)

  // Text before the poll block (strip the label line too)
  const text = raw.replace(/📊\s*Poll:\n((?:\d+\.\s*.+\n?)+)/, '').trim()

  return { text, poll: { options, label: 'Poll' } }
}

// ── Poll Widget ───────────────────────────────────────────────────────────────
const PollWidget: React.FC<{ options: string[] }> = ({ options }) => {
  const [voted, setVoted] = useState<number | null>(null)
  // Seed with deterministic-ish random vote counts for visual richness
  const [votes, setVotes] = useState<number[]>(() =>
    options.map((_, i) => Math.floor(Math.random() * 40) + (i === 0 ? 20 : 5))
  )

  const totalVotes = votes.reduce((a, b) => a + b, 0)

  const handleVote = (idx: number) => {
    if (voted !== null) return // already voted
    setVoted(idx)
    setVotes((prev) => prev.map((v, i) => (i === idx ? v + 1 : v)))
  }

  const pct = (v: number) => (totalVotes === 0 ? 0 : Math.round((v / (totalVotes + (voted === null ? 1 : 0))) * 100))

  // Colour palette for options
  const colours = ['var(--brand)', '#10b981', '#f59e0b', '#ef4444']

  return (
    <div
      className="mt-3 rounded-xl overflow-hidden border"
      style={{ borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-4 py-2.5 border-b"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        <BarChart2 size={14} style={{ color: 'var(--brand)' }} />
        <span className="text-xs font-semibold" style={{ color: 'var(--brand)' }}>Poll</span>
        <span className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>
          {totalVotes + (voted !== null ? 0 : 0)} votes · {voted === null ? 'Tap to vote' : 'Voted'}
        </span>
      </div>

      {/* Options */}
      <div className="flex flex-col divide-y" style={{ '--tw-divide-opacity': 1 } as React.CSSProperties}>
        {options.map((opt, i) => {
          const percent = pct(votes[i])
          const isVoted = voted === i
          const hasVoted = voted !== null

          return (
            <button
              key={i}
              onClick={() => handleVote(i)}
              disabled={hasVoted}
              className="relative w-full text-left px-4 py-3 transition-all duration-200 overflow-hidden"
              style={{
                background: 'var(--bg-primary)',
                cursor: hasVoted ? 'default' : 'pointer',
              }}
            >
              {/* Progress bar background */}
              {hasVoted && (
                <div
                  className="absolute inset-y-0 left-0 transition-all duration-700"
                  style={{
                    width: `${percent}%`,
                    background: isVoted
                      ? `${colours[i]}22`
                      : 'var(--bg-tertiary)',
                    borderRight: isVoted ? `3px solid ${colours[i]}` : 'none',
                  }}
                />
              )}

              {/* Content */}
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Option indicator */}
                  <div
                    className="w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center"
                    style={{
                      borderColor: isVoted ? colours[i] : 'var(--border)',
                      background: isVoted ? colours[i] : 'transparent',
                    }}
                  >
                    {isVoted && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <span
                    className="text-sm font-medium truncate"
                    style={{
                      color: isVoted ? colours[i] : 'var(--text-primary)',
                      fontWeight: isVoted ? 700 : 500,
                    }}
                  >
                    {opt}
                  </span>
                </div>

                {/* Percent (shown after voting) */}
                {hasVoted && (
                  <span
                    className="text-xs font-bold flex-shrink-0"
                    style={{ color: isVoted ? colours[i] : 'var(--text-muted)' }}
                  >
                    {percent}%
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* Footer */}
      <div
        className="px-4 py-2 text-[10px]"
        style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
      >
        {voted !== null
          ? `You voted for "${options[voted]}" · ${totalVotes} total votes`
          : 'Choose an option to see results'}
      </div>
    </div>
  )
}

// ── PostCard ──────────────────────────────────────────────────────────────────
export const PostCard: React.FC<PostCardProps> = ({ post, onDeleted }) => {
  const { user } = useAuthStore()
  const [liked, setLiked]           = useState(post.isLiked ?? false)
  const [bookmarked, setBookmarked] = useState(post.isBookmarked ?? false)
  const [likeCount, setLikeCount]   = useState(post.likes)
  const [shareCount, setShareCount] = useState(post.shares)
  const [commentCount, setCommentCount] = useState(post.comments)
  const [showMenu, setShowMenu]     = useState(false)
  const [copied, setCopied]         = useState(false)
  
  // Comments state
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<any[]>([])
  const [commentInput, setCommentInput] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)

  const isOwner = user?.id === post.author.id

  const { text, poll } = parsePoll(post.content)

  const copyLink = async () => {
    const url = `${window.location.origin}/feed?post=${post.id}`
    await navigator.clipboard.writeText(url).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    setShowMenu(false)

    // Increment share count
    try {
      const res = await postApi.share(post.id)
      setShareCount(res.data.data.shares)
    } catch { /* ignore */ }
  }

  const toggleComments = async () => {
    const willShow = !showComments
    setShowComments(willShow)
    
    if (willShow && comments.length === 0) {
      setLoadingComments(true)
      try {
        const res = await commentApi.getComments(post.id)
        setComments(res.data.data.comments)
      } catch { /* ignore */ }
      finally { setLoadingComments(false) }
    }
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentInput.trim()) return
    const content = commentInput.trim()
    setCommentInput('')
    
    try {
      const res = await commentApi.addComment(post.id, content)
      setComments((prev) => [...prev, res.data.data.comment])
      setCommentCount((c) => c + 1)
    } catch { /* ignore */ }
  }

  const handleLike = async () => {
    const wasLiked = liked
    setLiked(!wasLiked)
    setLikeCount((c) => wasLiked ? c - 1 : c + 1)
    try {
      if (wasLiked) {
        const res = await postApi.unlike(post.id)
        setLikeCount(res.data.data.likes)
      } else {
        const res = await postApi.like(post.id)
        setLikeCount(res.data.data.likes)
      }
    } catch {
      setLiked(wasLiked)
      setLikeCount((c) => wasLiked ? c + 1 : c - 1)
    }
  }

  const handleBookmark = async () => {
    const wasBookmarked = bookmarked
    setBookmarked(!wasBookmarked)
    try {
      if (wasBookmarked) await postApi.removeBookmark(post.id)
      else await postApi.bookmark(post.id)
    } catch {
      setBookmarked(wasBookmarked)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return
    try {
      await postApi.delete(post.id)
      onDeleted?.(post.id)
    } catch {
      alert('Failed to delete post.')
    }
    setShowMenu(false)
  }

  return (
    <article className="card px-5 py-4 hover:shadow-md transition-shadow duration-200 animate-fade-in relative">
      {/* Author row */}
      <div className="flex items-start justify-between mb-3">
        <Link to={`/profile/${post.author.username}`} className="flex items-center gap-3 group">
          <Avatar src={post.author.avatar} name={post.author.name} size="md" />
          <div>
            <p className="font-semibold text-sm leading-tight group-hover:underline transition-all" style={{ color: 'var(--text-primary)' }}>{post.author.name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>@{post.author.username} · {post.timeAgo}</p>
          </div>
        </Link>
        <div className="relative">
          <button
            onClick={() => setShowMenu((v) => !v)}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-tertiary)] transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <MoreHorizontal size={16} />
          </button>
          {showMenu && (
            <div
              className="absolute right-0 top-9 z-10 rounded-xl shadow-lg py-1 w-36 border"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border)' }}
            >
              {isOwner && (
                <button onClick={handleDelete} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors">
                  <Trash2 size={14} /> Delete
                </button>
              )}
              <button onClick={copyLink} className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-[var(--bg-secondary)] transition-colors" style={{ color: 'var(--text-secondary)' }}>
                {copied ? <Check size={14} /> : <Share2 size={14} />}
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Post text — preserve whitespace / newlines */}
      {text && (
        <p
          className="text-sm leading-relaxed mb-3 whitespace-pre-wrap break-words"
          style={{ color: 'var(--text-primary)' }}
        >
          {text}
        </p>
      )}

      {/* Poll widget */}
      {poll && <PollWidget options={poll.options} />}

      {/* Images */}
      {post.images && post.images.length > 0 && (
        <div className={clsx('mt-3 mb-3 overflow-hidden rounded-xl', post.images.length > 1 ? 'grid grid-cols-2 gap-1' : '')}>
          {post.images.map((img, i) => (
            <img
              key={i}
              src={img}
              alt=""
              className="w-full object-cover rounded-xl"
              style={{ maxHeight: post.images!.length > 1 ? '200px' : '320px' }}
            />
          ))}
        </div>
      )}

      {/* Action bar */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-1">
          <button
            onClick={handleLike}
            className={clsx('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150',
              liked
                ? 'text-red-500 bg-red-50 dark:bg-red-950/30'
                : 'text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'
            )}
          >
            <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
            <span>{formatCount(likeCount)}</span>
          </button>

          <button
            onClick={toggleComments}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--brand)] hover:bg-[var(--brand-light)] transition-all duration-150"
          >
            <MessageCircle size={15} />
            <span>{formatCount(commentCount)}</span>
          </button>

          <button
            onClick={copyLink}
            className={clsx('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150',
              copied
                ? 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                : 'text-[var(--text-muted)] hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
            )}
          >
            {copied ? <Check size={15} /> : <Share2 size={15} />}
            <span>{copied ? 'Copied!' : formatCount(shareCount)}</span>
          </button>
        </div>

        <button
          onClick={handleBookmark}
          className={clsx('w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150',
            bookmarked
              ? 'text-[var(--brand)] bg-[var(--brand-light)]'
              : 'text-[var(--text-muted)] hover:text-[var(--brand)] hover:bg-[var(--brand-light)]'
          )}
        >
          <Bookmark size={15} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Expandable Comments Section */}
      {showComments && (
        <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
          {loadingComments ? (
            <div className="py-4 flex justify-center">
              <div className="w-5 h-5 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Existing comments */}
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <Avatar src={c.author.avatar} name={c.author.name} size="sm" />
                  <div className="flex-1 bg-[var(--bg-secondary)] px-3 py-2 rounded-xl">
                    <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{c.author.name}</p>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>{c.content}</p>
                  </div>
                </div>
              ))}
              
              {/* Add comment input */}
              <form onSubmit={handleAddComment} className="flex items-center gap-2 mt-2">
                <Avatar src={user?.avatar} name={user?.name} size="sm" />
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Write a comment..."
                    className="w-full bg-[var(--bg-secondary)] rounded-full pl-4 pr-10 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    type="submit"
                    disabled={!commentInput.trim()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[var(--brand)] disabled:opacity-50 transition-opacity"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </article>
  )
}
