import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, Moon, Sun, Diamond, User, AtSign, Check } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useUIStore } from '../../store/uiStore'
import { AxiosError } from 'axios'
import { LegalModal } from '../../components/ui/LegalModal'
import { HelpCenterContent } from '../legal/HelpCenterContent'
import { PrivacyContent } from '../legal/PrivacyContent'
import { TermsContent } from '../legal/TermsContent'
import { ContactContent } from '../legal/ContactContent'

type Mode = 'login' | 'register'
type ModalType = 'help' | 'privacy' | 'terms' | 'contact' | null

const MODAL_CONFIG: Record<
  Exclude<ModalType, null>,
  { title: string; content: React.ReactNode }
> = {
  help:    { title: 'Help Center',      content: <HelpCenterContent /> },
  privacy: { title: 'Privacy Policy',   content: <PrivacyContent /> },
  terms:   { title: 'Terms of Service', content: <TermsContent /> },
  contact: { title: 'Contact Us',       content: <ContactContent /> },
}

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeModal, setActiveModal] = useState<ModalType>(null)

  const hasMinLen = password.length >= 8
  const hasUpper = /[A-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const isPasswordValid = hasMinLen && hasUpper && hasNumber

  const { login, register } = useAuthStore()
  const { isDark, toggleTheme } = useUIStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password || (mode === 'register' && (!name || !username))) {
      setError('Please fill in all fields.')
      return
    }
    if (mode === 'register' && !isPasswordValid) {
      setError('Please ensure your password meets all security requirements.')
      return
    }
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(name, username, email, password)
      }
      navigate('/feed')
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>
      setError(axiosErr.response?.data?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const modal = activeModal ? MODAL_CONFIG[activeModal] : null

  return (
    <>
      {/* ── Legal / Help modals ───────────────────────────────────────────── */}
      <LegalModal
        open={activeModal !== null}
        onClose={() => setActiveModal(null)}
        title={modal?.title ?? ''}
      >
        {modal?.content}
      </LegalModal>

      {/* ── Auth card ─────────────────────────────────────────────────────── */}
      <div
        className="min-h-screen flex items-center justify-center p-4 relative"
        style={{ background: 'var(--bg-secondary)' }}
      >
        <button
          onClick={toggleTheme}
          className="absolute top-5 right-5 w-10 h-10 rounded-xl flex items-center justify-center hover:bg-[var(--bg-tertiary)] transition-colors"
          style={{ color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
        >
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div className="card w-full max-w-[420px] animate-scale-in" style={{ background: 'var(--bg-primary)' }}>
          <div className="p-8 pb-6">
            <div className="flex flex-col items-center mb-8">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3" style={{ background: 'var(--brand)' }}>
                <Diamond size={22} className="text-white" fill="white" />
              </div>
              <span className="font-display font-bold text-2xl" style={{ color: 'var(--brand)' }}>ConnectX</span>
              <h1 className="font-display font-bold text-2xl mt-4 mb-1" style={{ color: 'var(--text-primary)' }}>
                {mode === 'login' ? 'Welcome Back' : 'Join ConnectX'}
              </h1>
              <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                {mode === 'login'
                  ? 'Join the conversation and connect with the world.'
                  : 'Create your account and start connecting.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div className="px-4 py-3 rounded-xl text-sm" style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca' }}>
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Full Name</label>
                    <div className="relative">
                      <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                      <input type="text" className="input-field pl-10" placeholder="Alex Rivera" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Username</label>
                    <div className="relative">
                      <AtSign size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                      <input type="text" className="input-field pl-10" placeholder="alex_design" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Email Address</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                  <input type="email" className="input-field pl-10" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-primary)' }}>Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input-field pl-10 pr-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {mode === 'register' && (
                  <div className="mt-2.5 flex flex-col gap-1.5 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-muted)' }}>Password Requirements</p>
                    <div className="flex items-center gap-2 text-xs transition-colors" style={{ color: hasMinLen ? '#10b981' : 'var(--text-secondary)' }}>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center ${hasMinLen ? 'bg-emerald-100 text-emerald-600' : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)]'}`}>
                        {hasMinLen ? <Check size={10} strokeWidth={3} /> : <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40" />}
                      </div>
                      At least 8 characters
                    </div>
                    <div className="flex items-center gap-2 text-xs transition-colors" style={{ color: hasUpper ? '#10b981' : 'var(--text-secondary)' }}>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center ${hasUpper ? 'bg-emerald-100 text-emerald-600' : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)]'}`}>
                        {hasUpper ? <Check size={10} strokeWidth={3} /> : <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40" />}
                      </div>
                      One uppercase letter
                    </div>
                    <div className="flex items-center gap-2 text-xs transition-colors" style={{ color: hasNumber ? '#10b981' : 'var(--text-secondary)' }}>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center ${hasNumber ? 'bg-emerald-100 text-emerald-600' : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)]'}`}>
                        {hasNumber ? <Check size={10} strokeWidth={3} /> : <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40" />}
                      </div>
                      One number
                    </div>
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading || (mode === 'register' && !isPasswordValid)} className="btn-primary w-full justify-center py-3 mt-1 disabled:opacity-50 transition-opacity">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                  </span>
                ) : (
                  <>{mode === 'login' ? 'Sign In →' : 'Create Account →'}</>
                )}
              </button>
            </form>
          </div>

          <div className="px-8 py-4 text-center rounded-b-2xl border-t border-[var(--border)]" style={{ background: 'var(--bg-secondary)' }}>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                className="font-semibold hover:underline"
                style={{ color: 'var(--brand)' }}
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
              >
                {mode === 'login' ? 'Create an account' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>

        {/* ── Footer links ─────────────────────────────────────────────────── */}
        <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6">
          {(
            [
              { label: 'Help Center', key: 'help'    },
              { label: 'Privacy',     key: 'privacy' },
              { label: 'Terms',       key: 'terms'   },
              { label: 'Contact',     key: 'contact' },
            ] as { label: string; key: ModalType }[]
          ).map(({ label, key }) => (
            <button
              key={key}
              onClick={() => setActiveModal(key)}
              className="text-xs transition-colors hover:underline"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--brand)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
