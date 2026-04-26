import { create } from 'zustand'
import type { User } from '../types'
import { authApi } from '../api'
import { tokenStore } from '../api/client'
import { connectSockets, disconnectSockets } from '../api/socket'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isInitialising: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, username: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  initAuth: () => Promise<void>
  updateUser: (user: User) => void
}

function normalise(u: Record<string, unknown>): User {
  return {
    id:         String(u.id ?? u._id ?? ''),
    name:       String(u.name ?? ''),
    username:   String(u.username ?? ''),
    avatar:     String(u.avatar ?? ''),
    bio:        u.bio as string | undefined,
    location:   u.location as string | undefined,
    website:    u.website as string | undefined,
    joinedDate: u.createdAt
      ? new Date(u.createdAt as string).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : undefined,
    following:  Number(u.followingCount ?? u.following ?? 0),
    followers:  Number(u.followersCount ?? u.followers ?? 0),
    // Backend uses postCount (singular) — check both for compatibility
    posts:      Number(u.postCount ?? u.postsCount ?? u.posts ?? 0),
    isOnline:   Boolean(u.isOnline ?? false),
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitialising: true,

  login: async (email, password) => {
    const res = await authApi.login(email, password)
    const { user, accessToken } = res.data.data
    tokenStore.set(accessToken)
    connectSockets()
    set({ user: normalise(user as unknown as Record<string, unknown>), isAuthenticated: true })
  },

  register: async (name, username, email, password) => {
    const res = await authApi.register({ name, username, email, password })
    const { user, accessToken } = res.data.data
    tokenStore.set(accessToken)
    connectSockets()
    set({ user: normalise(user as unknown as Record<string, unknown>), isAuthenticated: true })
  },

  logout: async () => {
    try { await authApi.logout() } catch { /* best effort */ }
    tokenStore.clear()
    disconnectSockets()
    set({ user: null, isAuthenticated: false })
  },

  initAuth: async () => {
    try {
      const res = await authApi.refresh()
      tokenStore.set(res.data.data.accessToken)
      const meRes = await authApi.me()
      connectSockets()
      set({ user: normalise(meRes.data.data.user as unknown as Record<string, unknown>), isAuthenticated: true })
    } catch {
      tokenStore.clear()
      set({ user: null, isAuthenticated: false })
    } finally {
      set({ isInitialising: false })
    }
  },

  updateUser: (user) => set({ user }),
}))
