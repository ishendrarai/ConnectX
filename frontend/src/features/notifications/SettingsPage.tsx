import React, { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Settings, Bell, Shield, Palette, Globe, ChevronRight, Check } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { usePrefsStore } from '../../store/prefsStore'
import type { NotifPrefs, PrivacyPrefs } from '../../store/prefsStore'

type SectionId = 'appearance' | 'notifications' | 'privacy' | 'language'

const sections: { id: SectionId; icon: React.ElementType; title: string; description: string }[] = [
  { id: 'appearance',    icon: Palette,  title: 'Appearance',         description: 'Theme, fonts, and display settings' },
  { id: 'notifications', icon: Bell,     title: 'Notifications',       description: 'Manage push, email, and in-app alerts' },
  { id: 'privacy',       icon: Shield,   title: 'Privacy & Security',  description: 'Control who sees your activity' },
  { id: 'language',      icon: Globe,    title: 'Language & Region',   description: 'Set your preferred language' },
]

// ── Saved toast ───────────────────────────────────────────────────────────────
const SavedToast: React.FC<{ show: boolean }> = ({ show }) => (
  <div
    className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium transition-all duration-300"
    style={{
      background: 'var(--brand)',
      color: '#fff',
      opacity: show ? 1 : 0,
      transform: show ? 'translateY(0)' : 'translateY(12px)',
      pointerEvents: 'none',
    }}
  >
    <Check size={15} /> Preferences saved
  </div>
)

// ── Toggle row ────────────────────────────────────────────────────────────────
const ToggleRow: React.FC<{
  label: string
  sub?: string
  value: boolean
  onChange: (v: boolean) => void
  separator?: boolean
  badge?: string
}> = ({ label, sub, value, onChange, separator = true, badge }) => (
  <div className={`flex items-center justify-between py-4 ${separator ? 'border-b border-[var(--border)]' : ''}`}>
    <div>
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
        {badge && (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--brand-light)', color: 'var(--brand)' }}>
            {badge}
          </span>
        )}
      </div>
      {sub && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
    </div>
    <button
      onClick={() => onChange(!value)}
      aria-checked={value}
      role="switch"
      className="relative w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:ring-offset-2"
      style={{ background: value ? 'var(--brand)' : 'var(--border)' }}
    >
      <span
        className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 shadow-sm"
        style={{ left: value ? '28px' : '4px' }}
      />
    </button>
  </div>
)

// ── SettingsPage ──────────────────────────────────────────────────────────────
export const SettingsPage: React.FC = () => {
  const { isDark, toggleTheme } = useUIStore()
  const { notif, privacy, language, setNotif, setPrivacy, setLanguage } = usePrefsStore()
  const location = useLocation()
  const [activeSection, setActiveSection] = useState<SectionId>(
    (location.state?.tab as SectionId) || 'appearance'
  )
  const [reducedMotion, setReducedMotion] = useState(false)
  const [showSaved, setShowSaved] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (location.state?.tab) {
      setActiveSection(location.state.tab as SectionId)
    }
  }, [location.state])

  const flashSaved = () => {
    setShowSaved(true)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => setShowSaved(false), 2200)
  }

  // Reduced motion — apply to DOM
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--anim-duration', reducedMotion ? '0ms' : ''
    )
    if (reducedMotion) document.documentElement.classList.add('reduce-motion')
    else document.documentElement.classList.remove('reduce-motion')
  }, [reducedMotion])

  const handleNotif = (key: keyof NotifPrefs, value: boolean) => {
    setNotif(key, value)
    // Demo: play sound when sound toggle is enabled
    if (key === 'sounds' && value) {
      import('../../store/prefsStore').then(({ playNotificationSound }) => {
        playNotificationSound()
      })
    }
    flashSaved()
  }

  const handlePrivacy = (key: keyof PrivacyPrefs, value: boolean) => {
    setPrivacy(key, value)
    flashSaved()
  }

  const handleLanguage = (lang: string) => {
    setLanguage(lang)
    flashSaved()
  }

  const handleTheme = () => {
    toggleTheme()
    flashSaved()
  }

  return (
    <div className="max-w-[760px] mx-auto py-6 px-4">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-light)' }}>
          <Settings size={18} style={{ color: 'var(--brand)' }} />
        </div>
        <h1 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>Settings</h1>
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-4">
        {/* Sidebar */}
        <div className="card p-2 self-start">
          {sections.map(({ id, icon: Icon, title }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`nav-link w-full ${activeSection === id ? 'active' : ''}`}
            >
              <Icon size={16} />
              <span>{title}</span>
              {activeSection !== id && <ChevronRight size={14} className="ml-auto opacity-40" />}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="card p-6">

          {/* ── Appearance ─────────────────────────────────────── */}
          {activeSection === 'appearance' && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-1" style={{ color: 'var(--text-primary)' }}>Appearance</h2>
              <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>Customize how ConnectX looks for you.</p>
              <ToggleRow
                label="Dark Mode"
                sub="Switch between light and dark themes"
                value={isDark}
                onChange={handleTheme}
              />
              <ToggleRow
                label="Reduced Motion"
                sub="Minimize animations for accessibility"
                value={reducedMotion}
                onChange={(v) => { setReducedMotion(v); flashSaved() }}
                separator={false}
              />
            </div>
          )}

          {/* ── Notifications ───────────────────────────────────── */}
          {activeSection === 'notifications' && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-1" style={{ color: 'var(--text-primary)' }}>Notifications</h2>
              <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>Choose what you're notified about.</p>

              <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>In-App Alerts</p>
              <ToggleRow label="Likes"         sub="When someone likes your posts"             value={notif.likes}    onChange={(v) => handleNotif('likes', v)} />
              <ToggleRow label="New followers" sub="When someone follows you"                  value={notif.follows}  onChange={(v) => handleNotif('follows', v)} />
              <ToggleRow label="Mentions"      sub="When you're mentioned in a post"           value={notif.mentions} onChange={(v) => handleNotif('mentions', v)} />
              <ToggleRow label="Comments"      sub="When someone comments on your posts"       value={notif.comments} onChange={(v) => handleNotif('comments', v)} />

              <p className="text-[10px] font-semibold uppercase tracking-wider mt-5 mb-2" style={{ color: 'var(--text-muted)' }}>Other</p>
              <ToggleRow
                label="Email Notifications"
                sub="Get a daily digest via email"
                value={notif.email}
                onChange={(v) => handleNotif('email', v)}
                badge="Soon"
              />
              <ToggleRow
                label="Notification Sounds"
                sub="Play a sound for new alerts"
                value={notif.sounds}
                onChange={(v) => handleNotif('sounds', v)}
                separator={false}
              />

              {/* Live preview of current prefs */}
              <div className="mt-5 p-3 rounded-xl border" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>Active alerts</p>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.entries(notif) as [keyof NotifPrefs, boolean][])
                    .filter(([k, v]) => v && k !== 'email' && k !== 'sounds')
                    .map(([k]) => (
                      <span
                        key={k}
                        className="text-[11px] px-2 py-0.5 rounded-full font-medium capitalize"
                        style={{ background: 'var(--brand-light)', color: 'var(--brand)' }}
                      >
                        {k === 'follows' ? 'New followers' : k}
                      </span>
                    ))}
                  {!notif.likes && !notif.follows && !notif.mentions && !notif.comments && (
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>All in-app alerts disabled</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Privacy & Security ──────────────────────────────── */}
          {activeSection === 'privacy' && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-1" style={{ color: 'var(--text-primary)' }}>Privacy & Security</h2>
              <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>Control who can see and interact with your content.</p>

              <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Account Privacy</p>
              <ToggleRow label="Private Account"     sub="Only your followers can see your posts"      value={privacy.privateAccount}   onChange={(v) => handlePrivacy('privateAccount', v)} />
              <ToggleRow label="Show Activity Status" sub="Let others see when you were last active"   value={privacy.showActivity}     onChange={(v) => handlePrivacy('showActivity', v)} />
              <ToggleRow label="Show Online Status"   sub="Display the green dot when you're online"  value={privacy.showOnlineStatus} onChange={(v) => handlePrivacy('showOnlineStatus', v)} />

              <p className="text-[10px] font-semibold uppercase tracking-wider mt-5 mb-2" style={{ color: 'var(--text-muted)' }}>Interactions</p>
              <ToggleRow label="Allow Tagging"   sub="Let others tag you in posts"          value={privacy.allowTagging}  onChange={(v) => handlePrivacy('allowTagging', v)} />
              <ToggleRow label="Allow Messages"  sub="Let anyone send you direct messages"  value={privacy.allowMessages} onChange={(v) => handlePrivacy('allowMessages', v)} separator={false} />

              {privacy.privateAccount && (
                <div className="mt-4 flex items-start gap-2 px-3 py-2.5 rounded-xl" style={{ background: '#fef3c7', border: '1px solid #fde68a' }}>
                  <span className="text-amber-500 mt-0.5">⚠️</span>
                  <p className="text-xs" style={{ color: '#92400e' }}>
                    Your account is <strong>private</strong>. New followers must be approved before they see your posts.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Language ────────────────────────────────────────── */}
          {activeSection === 'language' && (
            <div>
              <h2 className="font-display font-semibold text-lg mb-1" style={{ color: 'var(--text-primary)' }}>Language & Region</h2>
              <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>Set your preferred display language.</p>

              <div className="flex flex-col gap-2">
                {[
                  { code: 'en', label: 'English',  native: 'English',    flagCode: 'us' },
                  { code: 'es', label: 'Spanish',   native: 'Español',    flagCode: 'es' },
                  { code: 'fr', label: 'French',    native: 'Français',   flagCode: 'fr' },
                  { code: 'de', label: 'German',    native: 'Deutsch',    flagCode: 'de' },
                  { code: 'ja', label: 'Japanese',  native: '日本語',      flagCode: 'jp' },
                  { code: 'zh', label: 'Chinese',   native: '中文',        flagCode: 'cn' },
                  { code: 'ar', label: 'Arabic',    native: 'العربية',    flagCode: 'sa' },
                  { code: 'hi', label: 'Hindi',     native: 'हिन्दी',     flagCode: 'in' },
                ].map(({ code, label, native, flagCode }) => {
                  const isActive = language === code
                  return (
                    <button
                      key={code}
                      onClick={() => handleLanguage(code)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-150 text-left"
                      style={isActive
                        ? { borderColor: 'var(--brand)', background: 'var(--brand-light)' }
                        : { borderColor: 'var(--border)', background: 'transparent' }}
                    >
                      <div className="w-8 flex items-center justify-center flex-shrink-0">
                        <img
                          src={`https://flagcdn.com/w40/${flagCode}.png`}
                          srcSet={`https://flagcdn.com/w80/${flagCode}.png 2x`}
                          width="24"
                          alt={label}
                          className="rounded-sm shadow-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold" style={{ color: isActive ? 'var(--brand)' : 'var(--text-primary)' }}>{native}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
                      </div>
                      {isActive && (
                        <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'var(--brand)' }}>
                          <Check size={12} color="#fff" />
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs mt-4" style={{ color: 'var(--text-muted)' }}>
                Language preference is saved. Full UI translation coming soon.
              </p>
            </div>
          )}

        </div>
      </div>

      <SavedToast show={showSaved} />
    </div>
  )
}
