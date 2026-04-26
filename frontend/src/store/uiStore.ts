import { create } from 'zustand'

interface UIState {
  isDark: boolean
  isPostModalOpen: boolean
  toggleTheme: () => void
  openPostModal: () => void
  closePostModal: () => void
}

// Persist dark mode across refreshes
const savedDark = localStorage.getItem('cx_dark') === 'true'
if (savedDark) document.documentElement.classList.add('dark')

export const useUIStore = create<UIState>((set, get) => ({
  isDark: savedDark,
  isPostModalOpen: false,
  toggleTheme: () => {
    const next = !get().isDark
    set({ isDark: next })
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('cx_dark', String(next))
  },
  openPostModal: () => set({ isPostModalOpen: true }),
  closePostModal: () => set({ isPostModalOpen: false }),
}))
