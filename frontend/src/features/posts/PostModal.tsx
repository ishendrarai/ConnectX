import React, { useState, useRef, useEffect } from 'react'
import {
  X, Image, BarChart2, Smile, Globe, ChevronDown,
  Plus, Trash2, Check, Users, Lock,
} from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useAuthStore } from '../../store/authStore'
import { Avatar } from '../../components/ui/Avatar'
import { postApi } from '../../api'
import { AxiosError } from 'axios'

export const POST_PUBLISHED_EVENT = 'cx:post-published'

// ── Audience selector ────────────────────────────────────────────────────────
type Audience = 'everyone' | 'followers' | 'only-me'

const AUDIENCE_OPTIONS: {
  value: Audience
  label: string
  icon: React.ElementType
  description: string
  color: string
}[] = [
  {
    value: 'everyone',
    label: 'Everyone',
    icon: Globe,
    description: 'Visible to all users on ConnectX',
    color: '#10b981',
  },
  {
    value: 'followers',
    label: 'Followers',
    icon: Users,
    description: 'Only your followers can see this',
    color: 'var(--brand)',
  },
  {
    value: 'only-me',
    label: 'Only me',
    icon: Lock,
    description: 'Private — only visible to you',
    color: '#f59e0b',
  },
]

const AudienceDropdown: React.FC<{
  value: Audience
  onChange: (v: Audience) => void
  onClose: () => void
}> = ({ value, onChange, onClose }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute top-10 right-0 z-50 rounded-2xl shadow-xl border overflow-hidden w-64"
      style={{ background: 'var(--bg-primary)', borderColor: 'var(--border)' }}
    >
      <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Who can see this?</p>
      </div>
      {AUDIENCE_OPTIONS.map((opt) => {
        const Icon = opt.icon
        const isSelected = value === opt.value
        return (
          <button
            key={opt.value}
            onClick={() => { onChange(opt.value); onClose() }}
            className="flex items-center gap-3 w-full px-4 py-3 text-left transition-colors"
            style={{
              background: isSelected ? 'var(--bg-secondary)' : 'transparent',
            }}
            onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-tertiary)' }}
            onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: `${opt.color}18` }}
            >
              <Icon size={17} style={{ color: opt.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: isSelected ? opt.color : 'var(--text-primary)' }}>
                {opt.label}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{opt.description}</p>
            </div>
            {isSelected && (
              <Check size={16} className="flex-shrink-0" style={{ color: opt.color }} />
            )}
          </button>
        )
      })}
    </div>
  )
}

// ── Emoji data ────────────────────────────────────────────────────────────────
const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: 'Smileys',
    emojis: ['😀','😂','😍','🥰','😎','🤩','😅','🤣','😊','🙂','😏','😢','😭','😤','😡','🤯','🥳','😴','🤔','🫡','😇','🥺','😬','🙃','😋'],
  },
  {
    label: 'Gestures',
    emojis: ['👍','👎','👏','🙌','🤝','✌️','🤞','🫶','❤️','🔥','💯','⭐','🎉','🎊','🚀','💡','✅','❌','💬','📢'],
  },
  {
    label: 'Nature',
    emojis: ['🌍','🌈','☀️','🌙','⚡','🌊','🍀','🌸','🌺','🦋','🐶','🐱','🦁','🐸','🦊','🦄','🌵','🍄','🌴','🌻'],
  },
  {
    label: 'Food',
    emojis: ['🍕','🍔','🌮','🍜','🍣','🍩','🎂','☕','🧋','🍺','🥑','🍎','🍓','🫐','🥐','🍟','🌯','🥗','🍦','🧃'],
  },
  {
    label: 'Tech',
    emojis: ['💻','📱','⌨️','🖥️','🎮','📷','🎵','📚','📊','📈','🔒','🌐','⚙️','🛠️','💾','🖨️','📡','🔭','🧬','🤖'],
  },
]

// ── Emoji Picker ──────────────────────────────────────────────────────────────
const EmojiPicker: React.FC<{ onPick: (emoji: string) => void; onClose: () => void }> = ({ onPick, onClose }) => {
  const [activeGroup, setActiveGroup] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute bottom-14 left-0 rounded-2xl shadow-xl border z-50 w-72"
      style={{ background: 'var(--bg-primary)', borderColor: 'var(--border)' }}
    >
      {/* Group tabs */}
      <div className="flex border-b overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
        {EMOJI_GROUPS.map((g, i) => (
          <button
            key={i}
            onClick={() => setActiveGroup(i)}
            className="flex-shrink-0 px-3 py-2.5 text-xs font-medium transition-colors"
            style={activeGroup === i
              ? { color: 'var(--brand)', borderBottom: '2px solid var(--brand)' }
              : { color: 'var(--text-muted)' }}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Emoji grid */}
      <div className="p-2 grid grid-cols-8 gap-0.5 max-h-44 overflow-y-auto">
        {EMOJI_GROUPS[activeGroup].emojis.map((emoji, i) => (
          <button
            key={i}
            onClick={() => onPick(emoji)}
            className="w-8 h-8 text-lg flex items-center justify-center rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors"
            title={emoji}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Poll Builder ──────────────────────────────────────────────────────────────
const PollBuilder: React.FC<{
  options: string[]
  onChange: (options: string[]) => void
  onRemove: () => void
}> = ({ options, onChange, onRemove }) => {
  const update = (i: number, val: string) => {
    const next = [...options]
    next[i] = val
    onChange(next)
  }
  const add = () => { if (options.length < 4) onChange([...options, '']) }
  const remove = (i: number) => onChange(options.filter((_, idx) => idx !== i))

  return (
    <div
      className="mt-3 rounded-xl p-3 border"
      style={{ borderColor: 'var(--brand)', background: 'var(--brand-light)' }}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold" style={{ color: 'var(--brand)' }}>📊 Poll Options</p>
        <button onClick={onRemove} className="text-xs flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
          <X size={12} /> Remove poll
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className="w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center text-[10px] font-bold"
              style={{ borderColor: 'var(--brand)', color: 'var(--brand)' }}
            >
              {i + 1}
            </div>
            <input
              value={opt}
              onChange={(e) => update(i, e.target.value)}
              placeholder={`Option ${i + 1}`}
              maxLength={60}
              className="flex-1 px-3 py-1.5 rounded-lg text-sm outline-none"
              style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
              }}
            />
            {options.length > 2 && (
              <button onClick={() => remove(i)} style={{ color: 'var(--text-muted)' }}>
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      {options.length < 4 && (
        <button
          onClick={add}
          className="mt-2 flex items-center gap-1.5 text-xs font-medium"
          style={{ color: 'var(--brand)' }}
        >
          <Plus size={13} /> Add option
        </button>
      )}
    </div>
  )
}

// ── PostModal ─────────────────────────────────────────────────────────────────
export const PostModal: React.FC = () => {
  const { closePostModal } = useUIStore()
  const { user } = useAuthStore()

  const [content, setContent]           = useState('')
  const [images, setImages]             = useState<string[]>([])
  const [imageInput, setImageInput]     = useState('')
  const [showImageBox, setShowImageBox] = useState(false)
  const [pollOptions, setPollOptions]   = useState<string[] | null>(null)
  const [showEmoji, setShowEmoji]       = useState(false)
  const [audience, setAudience]         = useState<Audience>('everyone')
  const [showAudience, setShowAudience] = useState(false)
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState('')

  const selectedAudience = AUDIENCE_OPTIONS.find((o) => o.value === audience)!

  const textRef      = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const maxChars     = 500

  // ── Image ──────────────────────────────────────────────────────────────────
  const handleImageButtonClick = () => {
    setShowImageBox((v) => !v)
    // Also trigger native file picker for local files
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - images.length)
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string
        setImages((prev) => (prev.length < 4 ? [...prev, dataUrl] : prev))
      }
      reader.readAsDataURL(file)
    })
    // Reset input so same file can be re-selected
    e.target.value = ''
  }

  const addImageUrl = () => {
    const url = imageInput.trim()
    if (!url || images.length >= 4) return
    setImages((prev) => [...prev, url])
    setImageInput('')
  }

  const removeImage = (i: number) => setImages((prev) => prev.filter((_, idx) => idx !== i))

  // ── Poll ───────────────────────────────────────────────────────────────────
  const togglePoll = () => {
    setPollOptions((prev) => (prev === null ? ['', ''] : null))
  }

  // ── Emoji ──────────────────────────────────────────────────────────────────
  const insertEmoji = (emoji: string) => {
    const ta = textRef.current
    if (!ta) { setContent((c) => c + emoji); return }
    const start = ta.selectionStart ?? content.length
    const end   = ta.selectionEnd   ?? content.length
    const next  = content.slice(0, start) + emoji + content.slice(end)
    setContent(next)
    // Restore cursor after emoji
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(start + emoji.length, start + emoji.length)
    })
  }

  // ── Publish ────────────────────────────────────────────────────────────────
  const canPublish = content.trim().length > 0 || images.length > 0 ||
    (pollOptions !== null && pollOptions.some((o) => o.trim()))

  const handlePublish = async () => {
    if (!canPublish) return
    setLoading(true)
    setError('')
    try {
      // Embed poll as structured text if present
      let finalContent = content.trim()
      if (pollOptions) {
        const valid = pollOptions.filter((o) => o.trim())
        if (valid.length >= 2) {
          finalContent += (finalContent ? '\n\n' : '') +
            '📊 Poll:\n' + valid.map((o, i) => `${i + 1}. ${o.trim()}`).join('\n')
        }
      }

      const res = await postApi.create(finalContent, images.filter((img) => !img.startsWith('data:')))
      window.dispatchEvent(new CustomEvent(POST_PUBLISHED_EVENT, { detail: res.data.data.post }))
      closePostModal()
    } catch (err) {
      const ae = err as AxiosError<{ message: string }>
      setError(ae.response?.data?.message ?? 'Failed to publish post.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) closePostModal() }}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="card w-full max-w-lg animate-scale-in" style={{ background: 'var(--bg-primary)' }}>

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 p-4 border-b border-[var(--border)]">
          {user && <Avatar src={user.avatar} name={user.name} size="md" isOnline />}
          <div className="flex-1">
            <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Drafting your update...</p>
          </div>
          {/* Audience selector */}
          <div className="relative">
            <button
              onClick={() => setShowAudience((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
              style={{
                borderColor: showAudience ? selectedAudience.color : 'var(--border)',
                color: showAudience ? selectedAudience.color : 'var(--text-secondary)',
                background: showAudience ? `${selectedAudience.color}10` : 'transparent',
              }}
            >
              <selectedAudience.icon size={13} />
              {selectedAudience.label}
              <ChevronDown size={12} style={{ transform: showAudience ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>
            {showAudience && (
              <AudienceDropdown
                value={audience}
                onChange={setAudience}
                onClose={() => setShowAudience(false)}
              />
            )}
          </div>
          <button
            onClick={closePostModal}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-tertiary)] transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Body ───────────────────────────────────────────────────────────── */}
        <div className="p-4">
          <textarea
            ref={textRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's happening in your world?"
            maxLength={maxChars}
            rows={4}
            className="w-full bg-transparent text-sm resize-none outline-none placeholder:text-[var(--text-muted)] leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
            autoFocus
          />

          {error && <p className="text-xs text-red-500 mt-1">{error}</p>}

          {/* Image URL input (shown when image button toggled) */}
          {showImageBox && (
            <div className="flex gap-2 mt-2">
              <input
                value={imageInput}
                onChange={(e) => setImageInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addImageUrl()}
                placeholder="Or paste image URL and press Enter"
                className="input-field text-xs flex-1 py-1.5"
              />
              {imageInput && (
                <button
                  onClick={addImageUrl}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{ background: 'var(--brand)', color: '#fff' }}
                >
                  Add
                </button>
              )}
            </div>
          )}

          {/* Image previews */}
          {images.length > 0 && (
            <div
              className={`mt-3 overflow-hidden rounded-xl ${images.length > 1 ? 'grid grid-cols-2 gap-1' : ''}`}
            >
              {images.map((img, i) => (
                <div key={i} className="relative">
                  <img
                    src={img}
                    alt=""
                    className="w-full object-cover rounded-xl"
                    style={{ maxHeight: images.length > 1 ? 140 : 220 }}
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/400x200?text=Invalid' }}
                  />
                  <button
                    onClick={() => removeImage(i)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-white shadow"
                    style={{ background: 'rgba(0,0,0,0.65)' }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {images.length > 0 && images.length < 4 && (
            <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
              {4 - images.length} more image{4 - images.length !== 1 ? 's' : ''} can be added
            </p>
          )}

          {/* Poll builder */}
          {pollOptions !== null && (
            <PollBuilder
              options={pollOptions}
              onChange={setPollOptions}
              onRemove={() => setPollOptions(null)}
            />
          )}
        </div>

        {/* ── Footer ─────────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-4 py-3 border-t border-[var(--border)] relative">
          <div className="flex items-center gap-1 relative">

            {/* Image button */}
            <button
              onClick={handleImageButtonClick}
              disabled={images.length >= 4}
              title="Add image (upload or URL)"
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors disabled:opacity-40"
              style={{
                color: showImageBox ? '#fff' : 'var(--brand)',
                background: showImageBox ? 'var(--brand)' : undefined,
              }}
              onMouseEnter={(e) => !showImageBox && (e.currentTarget.style.background = 'var(--brand-light)')}
              onMouseLeave={(e) => !showImageBox && (e.currentTarget.style.background = 'transparent')}
            >
              <Image size={17} />
            </button>

            {/* Poll button */}
            <button
              onClick={togglePoll}
              title="Create a poll"
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
              style={{
                color: pollOptions !== null ? '#fff' : 'var(--brand)',
                background: pollOptions !== null ? 'var(--brand)' : undefined,
              }}
              onMouseEnter={(e) => pollOptions === null && (e.currentTarget.style.background = 'var(--brand-light)')}
              onMouseLeave={(e) => pollOptions === null && (e.currentTarget.style.background = 'transparent')}
            >
              {pollOptions !== null ? <Check size={17} /> : <BarChart2 size={17} />}
            </button>

            {/* Emoji button */}
            <button
              onClick={() => setShowEmoji((v) => !v)}
              title="Add emoji"
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
              style={{
                color: showEmoji ? '#fff' : 'var(--brand)',
                background: showEmoji ? 'var(--brand)' : undefined,
              }}
              onMouseEnter={(e) => !showEmoji && (e.currentTarget.style.background = 'var(--brand-light)')}
              onMouseLeave={(e) => !showEmoji && (e.currentTarget.style.background = 'transparent')}
            >
              <Smile size={17} />
            </button>

            {/* Emoji picker */}
            {showEmoji && (
              <EmojiPicker
                onPick={(emoji) => { insertEmoji(emoji); setShowEmoji(false) }}
                onClose={() => setShowEmoji(false)}
              />
            )}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {/* Char counter with circular indicator */}
            <div className="relative w-7 h-7 flex items-center justify-center">
              <svg className="absolute inset-0 w-7 h-7 -rotate-90" viewBox="0 0 28 28">
                <circle cx="14" cy="14" r="11" fill="none" stroke="var(--border)" strokeWidth="2.5" />
                <circle
                  cx="14" cy="14" r="11" fill="none"
                  stroke={content.length > maxChars * 0.9 ? '#ef4444' : 'var(--brand)'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 11}`}
                  strokeDashoffset={`${2 * Math.PI * 11 * (1 - content.length / maxChars)}`}
                  style={{ transition: 'stroke-dashoffset 0.15s, stroke 0.2s' }}
                />
              </svg>
              {content.length > maxChars * 0.8 && (
                <span className="text-[9px] font-bold z-10" style={{ color: content.length > maxChars * 0.9 ? '#ef4444' : 'var(--text-muted)' }}>
                  {maxChars - content.length}
                </span>
              )}
            </div>

            <button
              onClick={handlePublish}
              disabled={loading || !canPublish}
              className="btn-primary"
            >
              {loading
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : 'Publish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
