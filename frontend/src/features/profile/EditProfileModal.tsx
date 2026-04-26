import React, { useState, useRef } from 'react'
import {
  X, Camera, Link2, MapPin, Briefcase, Calendar,
  Globe, AtSign, FileText, Check, Loader,
} from 'lucide-react'
import { authApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import type { User } from '../../types'

interface EditProfileModalProps {
  profile: User
  onClose: () => void
  onSaved: (updated: User) => void
}

function normaliseUser(u: Record<string, unknown>): User {
  return {
    id:         String(u.id ?? u._id ?? ''),
    name:       String(u.name ?? ''),
    username:   String(u.username ?? ''),
    avatar:     String(u.avatar ?? ''),
    coverImage: (u.coverImage as string | undefined) || undefined,
    bio:        (u.bio as string | undefined) || undefined,
    location:   (u.location as string | undefined) || undefined,
    website:    (u.website as string | undefined) || undefined,
    title:      (u.title as string | undefined) || undefined,
    birthdate:  (u.birthdate as string | undefined) || undefined,
    joinedDate: u.createdAt
      ? new Date(u.createdAt as string).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : (u.joinedDate as string | undefined),
    following:  Number(u.following ?? u.followingCount ?? 0),
    followers:  Number(u.followers ?? u.followersCount ?? 0),
    posts:      Number(u.postCount ?? u.postsCount ?? u.posts ?? 0),
    isOnline:   Boolean(u.isOnline ?? false),
  }
}

// ── Avatar picker ─────────────────────────────────────────────────────────────
const AvatarPicker: React.FC<{
  current: string
  name: string
  onChange: (url: string) => void
}> = ({ current, name, onChange }) => {
  const fileRef = useRef<HTMLInputElement>(null)
  const [urlInput, setUrlInput] = useState('')
  const [showUrl, setShowUrl] = useState(false)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => onChange(ev.target?.result as string)
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleUrl = () => {
    if (urlInput.trim()) { onChange(urlInput.trim()); setUrlInput(''); setShowUrl(false) }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Avatar with camera overlay */}
      <div className="relative group cursor-pointer" onClick={() => fileRef.current?.click()}>
        {current ? (
          <img
            src={current}
            alt={name}
            className="w-24 h-24 rounded-full object-cover ring-4 ring-[var(--bg-primary)]"
            onError={(e) => { (e.target as HTMLImageElement).src = '' }}
          />
        ) : (
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold text-white ring-4 ring-[var(--bg-primary)]"
            style={{ background: 'var(--brand)' }}
          >
            {name.charAt(0).toUpperCase()}
          </div>
        )}
        {/* Overlay */}
        <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Camera size={22} className="text-white" />
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      <div className="flex items-center gap-2">
        <button
          onClick={() => fileRef.current?.click()}
          className="text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors hover:bg-[var(--bg-secondary)]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
        >
          Upload photo
        </button>
        <button
          onClick={() => setShowUrl((v) => !v)}
          className="text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors hover:bg-[var(--bg-secondary)]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
        >
          Use URL
        </button>
        {current && (
          <button
            onClick={() => onChange('')}
            className="text-xs px-3 py-1.5 rounded-lg font-medium text-red-500 border border-red-200 hover:bg-red-50 transition-colors"
          >
            Remove
          </button>
        )}
      </div>

      {showUrl && (
        <div className="flex gap-2 w-full">
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleUrl()}
            placeholder="Paste image URL..."
            className="input-field text-xs flex-1 py-1.5"
          />
          <button onClick={handleUrl} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: 'var(--brand)', color: '#fff' }}>
            Apply
          </button>
        </div>
      )}
    </div>
  )
}

// ── Cover picker ──────────────────────────────────────────────────────────────
const CoverPicker: React.FC<{
  current: string
  onChange: (url: string) => void
}> = ({ current, onChange }) => {
  const fileRef = useRef<HTMLInputElement>(null)

  const GRADIENTS = [
    'linear-gradient(135deg,#6441ff,#a78bfa)',
    'linear-gradient(135deg,#ec4899,#f97316)',
    'linear-gradient(135deg,#0ea5e9,#22d3ee)',
    'linear-gradient(135deg,#10b981,#84cc16)',
    'linear-gradient(135deg,#f59e0b,#ef4444)',
    'linear-gradient(135deg,#1e293b,#334155)',
  ]

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => onChange(ev.target?.result as string)
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  return (
    <div>
      {/* Preview */}
      <div
        className="h-28 rounded-xl mb-3 relative group cursor-pointer overflow-hidden"
        style={{ background: current.startsWith('linear') ? current : undefined }}
        onClick={() => fileRef.current?.click()}
      >
        {current && !current.startsWith('linear') && (
          <img src={current} alt="" className="w-full h-full object-cover" />
        )}
        {!current && (
          <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, var(--brand-light), var(--bg-tertiary))' }} />
        )}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Camera size={20} className="text-white" />
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      {/* Gradient presets */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
          Quick gradients
        </p>
        <div className="flex gap-2 flex-wrap">
          {GRADIENTS.map((g, i) => (
            <button
              key={i}
              onClick={() => onChange(g)}
              className="w-8 h-8 rounded-lg ring-offset-1 transition-all"
              style={{
                background: g,
                ringColor: current === g ? 'var(--brand)' : 'transparent',
                outline: current === g ? '2px solid var(--brand)' : 'none',
              }}
            />
          ))}
          <button
            onClick={() => fileRef.current?.click()}
            className="w-8 h-8 rounded-lg border-2 border-dashed flex items-center justify-center transition-colors hover:bg-[var(--bg-tertiary)]"
            style={{ borderColor: 'var(--border)' }}
          >
            <Camera size={13} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Labelled input ────────────────────────────────────────────────────────────
const Field: React.FC<{
  label: string
  icon: React.ElementType
  value: string
  onChange: (v: string) => void
  placeholder?: string
  maxLength?: number
  prefix?: string
  type?: string
}> = ({ label, icon: Icon, value, onChange, placeholder, maxLength, prefix, type = 'text' }) => (
  <div>
    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>{label}</label>
    <div
      className="flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-colors focus-within:ring-2 focus-within:ring-[var(--brand)] focus-within:ring-offset-1"
      style={{ borderColor: 'var(--border)', background: 'var(--bg-primary)' }}
    >
      <Icon size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
      {prefix && <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{prefix}</span>}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="flex-1 bg-transparent text-sm outline-none"
        style={{ color: 'var(--text-primary)' }}
      />
      {maxLength && value.length > maxLength * 0.75 && (
        <span className="text-[10px] flex-shrink-0" style={{ color: value.length >= maxLength ? '#ef4444' : 'var(--text-muted)' }}>
          {value.length}/{maxLength}
        </span>
      )}
    </div>
  </div>
)

// ── Main modal ────────────────────────────────────────────────────────────────
export const EditProfileModal: React.FC<EditProfileModalProps> = ({ profile, onClose, onSaved }) => {
  const { updateUser } = useAuthStore()

  const [avatar,    setAvatar]    = useState(profile.avatar ?? '')
  const [cover,     setCover]     = useState(profile.coverImage ?? '')
  const [name,      setName]      = useState(profile.name)
  const [username,  setUsername]  = useState(profile.username)
  const [bio,       setBio]       = useState(profile.bio ?? '')
  const [location,  setLocation]  = useState(profile.location ?? '')
  const [website,   setWebsite]   = useState(profile.website ?? '')
  const [title,     setTitle]     = useState(profile.title ?? '')
  const [birthdate, setBirthdate] = useState(profile.birthdate ?? '')

  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState(false)

  const maxBio = 160

  const handleSave = async () => {
    if (!name.trim()) { setError('Display name is required.'); return }
    setSaving(true)
    setError('')
    try {
      const res = await authApi.updateMe({
        name: name.trim(),
        username: username.trim() || undefined,
        bio:  bio.trim() || undefined,
        location: location.trim() || undefined,
        website:  website.trim() || undefined,
        avatar:   avatar || undefined,
        coverImage: cover || undefined,
        title: title.trim() || undefined,
        birthdate: birthdate || undefined,
      })
      const updated = normaliseUser(res.data.data.user as unknown as Record<string, unknown>)
      updateUser(updated)
      onSaved(updated)
      setSuccess(true)
      setTimeout(onClose, 800)
    } catch (err: any) {
      console.error(err)
      const data = err.response?.data
      if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
        setError(data.errors[0].message)
      } else {
        setError(data?.message || err.message || 'Failed to save changes. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden animate-scale-in flex flex-col"
        style={{ background: 'var(--bg-primary)', maxHeight: '90vh' }}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Edit Profile</h2>
          <div className="flex items-center gap-2">
            {error && <p className="text-xs text-red-500 max-w-[200px] truncate">{error}</p>}
            <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-tertiary)] transition-colors" style={{ color: 'var(--text-muted)' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div className="overflow-y-auto flex-1 px-5 py-5 flex flex-col gap-6">

          {/* Cover photo */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>Cover Photo</p>
            <CoverPicker current={cover} onChange={setCover} />
          </div>

          {/* Avatar */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>Profile Photo</p>
            <AvatarPicker current={avatar} name={name} onChange={setAvatar} />
          </div>

          <hr style={{ borderColor: 'var(--border)' }} />

          {/* Basic info */}
          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Basic Info</p>

            <Field label="Display Name *" icon={AtSign} value={name} onChange={setName} placeholder="Your name" maxLength={50} />

            <Field
              label="Username"
              icon={AtSign}
              value={username}
              onChange={(val) => setUsername(val.replace(/[@\s]/g, ''))}
              placeholder="username"
              maxLength={30}
              prefix="@"
            />

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>Bio</label>
              <div
                className="rounded-xl border transition-colors focus-within:ring-2 focus-within:ring-[var(--brand)] focus-within:ring-offset-1"
                style={{ borderColor: 'var(--border)', background: 'var(--bg-primary)' }}
              >
                <div className="flex gap-2 p-3">
                  <FileText size={15} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell the world a little about yourself..."
                    maxLength={maxBio}
                    rows={3}
                    className="flex-1 bg-transparent text-sm outline-none resize-none leading-relaxed"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
                <div className="px-3 pb-2 flex justify-between items-center">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Markdown supported</span>
                  <span className="text-[10px]" style={{ color: bio.length >= maxBio ? '#ef4444' : 'var(--text-muted)' }}>
                    {bio.length} / {maxBio}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Work & life */}
          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Work & Life</p>
            <Field label="Job Title / Profession" icon={Briefcase} value={title} onChange={setTitle} placeholder="e.g. Senior Product Designer" maxLength={60} />
            <Field label="Location" icon={MapPin} value={location} onChange={setLocation} placeholder="City, Country" maxLength={60} />
            <Field label="Date of Birth" icon={Calendar} value={birthdate} onChange={setBirthdate} type="date" />
          </div>

          {/* Online presence */}
          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Online Presence</p>
            <Field label="Website" icon={Globe} value={website} onChange={setWebsite} placeholder="yoursite.com" maxLength={100} />
            <Field label="LinkedIn" icon={Link2} value={''} onChange={() => {}} placeholder="linkedin.com/in/yourprofile" />
            <Field label="GitHub" icon={Link2} value={''} onChange={() => {}} placeholder="github.com/yourusername" />
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="px-5 py-4 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Changes are saved to your profile immediately.</p>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm border font-medium transition-colors hover:bg-[var(--bg-tertiary)]" style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || success}
              className="btn-primary flex items-center gap-2 min-w-[90px] justify-center"
            >
              {saving
                ? <><Loader size={14} className="animate-spin" /> Saving...</>
                : success
                ? <><Check size={14} /> Saved!</>
                : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
