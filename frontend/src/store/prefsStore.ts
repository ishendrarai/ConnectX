/**
 * Notification & Privacy preferences store.
 * Persisted to localStorage so settings survive page refreshes.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface NotifPrefs {
  likes: boolean
  follows: boolean
  mentions: boolean
  comments: boolean
  email: boolean
  sounds: boolean
}

export interface PrivacyPrefs {
  privateAccount: boolean
  showActivity: boolean
  showOnlineStatus: boolean
  allowTagging: boolean
  allowMessages: boolean
}

interface PrefsState {
  notif: NotifPrefs
  privacy: PrivacyPrefs
  language: string
  setNotif: (key: keyof NotifPrefs, value: boolean) => void
  setPrivacy: (key: keyof PrivacyPrefs, value: boolean) => void
  setLanguage: (lang: string) => void
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      notif: {
        likes:    true,
        follows:  true,
        mentions: true,
        comments: true,
        email:    false,
        sounds:   false,
      },
      privacy: {
        privateAccount:  false,
        showActivity:    true,
        showOnlineStatus:true,
        allowTagging:    true,
        allowMessages:   true,
      },
      language: 'en',

      setNotif: (key, value) =>
        set((s) => ({ notif: { ...s.notif, [key]: value } })),

      setPrivacy: (key, value) =>
        set((s) => ({ privacy: { ...s.privacy, [key]: value } })),

      setLanguage: (lang) => set({ language: lang }),
    }),
    {
      name: 'cx_prefs', // localStorage key
    }
  )
)

// ── Notification sound helper ─────────────────────────────────────────────────
let audioCtx: AudioContext | null = null

export function playNotificationSound(): void {
  try {
    if (!audioCtx) audioCtx = new AudioContext()
    const ctx = audioCtx

    // Short, pleasant two-tone ping
    const times = [0, 0.12]
    const freqs  = [880, 1100]

    times.forEach((when, i) => {
      const osc  = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = freqs[i]
      osc.type = 'sine'
      gain.gain.setValueAtTime(0.18, ctx.currentTime + when)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + 0.25)
      osc.start(ctx.currentTime + when)
      osc.stop(ctx.currentTime + when + 0.3)
    })
  } catch {
    // AudioContext blocked — silent fail
  }
}
