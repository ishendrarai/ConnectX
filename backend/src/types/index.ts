/**
 * src/types/index.ts
 * Shared TypeScript interfaces and type definitions for ConnectX.
 */

import type { Request } from 'express'
import type { Types } from 'mongoose'

// ── API Response shapes ───────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean
  statusCode: number
  message: string
  data?: T
}

export interface PaginatedResult<T> {
  items: T[]
  nextCursor: string | null
  hasMore: boolean
  total?: number
}

// ── JWT Payloads ──────────────────────────────────────────────────────────────

export interface JwtAccessPayload {
  /** MongoDB User ObjectId as string */
  sub: string
  /** Unique token ID for blacklisting */
  jti: string
  iat?: number
  exp?: number
}

export interface JwtRefreshPayload {
  sub: string
  jti: string
  iat?: number
  exp?: number
}

// ── Auth Request extension ────────────────────────────────────────────────────

export interface AuthenticatedRequest extends Request {
  userId: string
  username: string
}

// ── User types ────────────────────────────────────────────────────────────────

export interface UserPublicProfile {
  id: string
  name: string
  username: string
  avatar: string
  bio?: string
  location?: string
  website?: string
  coverImage?: string
  followersCount: number
  followingCount: number
  postCount: number
  isOnline: boolean
  isFollowing?: boolean
  createdAt: Date
}

// ── Post types ────────────────────────────────────────────────────────────────

export interface PostPublic {
  id: string
  author: UserPublicProfile
  content: string
  images: string[]
  tags: string[]
  likes: number
  comments: number
  shares: number
  isLiked: boolean
  isBookmarked: boolean
  timeAgo: string
  createdAt: Date
}

// ── Follow types ──────────────────────────────────────────────────────────────

export interface FollowSummary {
  id: string
  followerId: Types.ObjectId | string
  followingId: Types.ObjectId | string
  createdAt: Date
}

// ── Notification types ────────────────────────────────────────────────────────

export type NotificationType = 'like' | 'comment' | 'follow' | 'share' | 'mention'

export interface NotificationPublic {
  id: string
  type: NotificationType
  sender: Pick<UserPublicProfile, 'id' | 'name' | 'username' | 'avatar'>
  post?: { id: string; content: string }
  content: string
  read: boolean
  createdAt: Date
}

// ── Cursor Pagination ─────────────────────────────────────────────────────────

export interface CursorPageOptions {
  cursor?: string
  limit: number
}

export interface CursorPage<T> {
  items: T[]
  nextCursor: string | null
}

// ── Socket Events ─────────────────────────────────────────────────────────────

export interface SocketEvents {
  new_post: PostPublic
  new_like: { postId: string; likes: number; likerId: string }
  new_follower: NotificationPublic
  notification: NotificationPublic
}
