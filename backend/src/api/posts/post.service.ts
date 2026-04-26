/**
 * src/api/posts/post.service.ts
 * Post business logic — production-grade:
 *
 * Performance patterns:
 *  - cursor-based pagination ({ _id: { $lt: cursor } }) — NO offset/skip
 *  - .lean() on all read queries (no Mongoose hydration overhead)
 *  - projections to limit returned fields
 *  - Promise.all for parallel DB + Redis ops
 *  - Redis sorted-set caching for the global feed
 *
 * Features:
 *  - Soft delete (isDeleted flag)
 *  - Tag extraction from post content (#hashtag)
 *  - like/unlike (idempotent via LikeModel unique index)
 *  - Bookmark/unbookmark
 *  - Real-time emissions via Socket.io (new_post, new_like)
 */

import { Types } from 'mongoose'
import { PostModel, IPost } from './post.model'
import { LikeModel } from './like.model'
import { BookmarkModel } from './bookmark.model'
import { UserModel } from '../auth/auth.model'
import { FollowModel } from '../follows/follow.model'
import { NotificationModel } from '../notifications/notification.model'
import { AppError } from '../../middleware/error.middleware'
import { emitNewPost, emitNewLike, emitNotification } from '../../lib/socket'
import {
  getCache,
  setCache,
  addPostToFeedCache,
  getGlobalFeedFromCache,
  invalidateGlobalFeedCache,
  invalidateUserFeedCache,
} from '../../config/redis'
import { env } from '../../config/env'
import { buildCursorPage, cursorFilter, clampLimit } from '../../utils/pagination'
import type { CreatePostInput, FeedQuery } from './post.validation'

// ── Internal types ────────────────────────────────────────────────────────────

type LeanPost = Record<string, unknown> & {
  _id: Types.ObjectId
  createdAt: Date
}

interface PostWithMeta extends Record<string, unknown> {
  id: string
  isLiked: boolean
  isBookmarked: boolean
  timeAgo: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60)    return `${seconds}s`
  if (seconds < 3600)  return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}

/** Extract #hashtags from post content */
function extractTags(content: string): string[] {
  const matches = content.match(/#[a-zA-Z0-9_]+/g) ?? []
  return [...new Set(matches.map((t) => t.toLowerCase()))].slice(0, 10)
}

/**
 * Batch-decorate posts with isLiked, isBookmarked, timeAgo.
 * Uses Promise.all — avoids N+1 queries.
 */
async function decoratePosts(
  posts: LeanPost[],
  requesterId: string
): Promise<PostWithMeta[]> {
  if (!posts.length) return []

  const postIds = posts.map((p) => p._id)

  const [likes, bookmarks] = await Promise.all([
    LikeModel.find({ user: requesterId, post: { $in: postIds } })
      .select('post')
      .lean(),
    BookmarkModel.find({ user: requesterId, post: { $in: postIds } })
      .select('post')
      .lean(),
  ])

  const likedSet      = new Set(likes.map((l) => l.post.toString()))
  const bookmarkedSet = new Set(bookmarks.map((b) => b.post.toString()))

  return posts.map((p) => ({
    ...p,
    id:           p._id.toString(),
    isLiked:      likedSet.has(p._id.toString()),
    isBookmarked: bookmarkedSet.has(p._id.toString()),
    timeAgo:      timeAgo(p.createdAt),
  })) as PostWithMeta[]
}

// ── Feed ──────────────────────────────────────────────────────────────────────

export async function getFeed(
  requesterId: string,
  query: FeedQuery
): Promise<{ posts: PostWithMeta[]; nextCursor: string | null }> {
  const limit = clampLimit(query.limit, 50)
  const baseFilter: Record<string, unknown> = { isDeleted: false }

  if (query.cursor) {
    baseFilter._id = { $lt: new Types.ObjectId(query.cursor) }
  }

  if (query.type === 'following') {
    return getFollowingFeed(requesterId, baseFilter, limit)
  }

  // ── Global feed — try Redis sorted-set cache first (for-you) ──────────────
  if (!query.cursor) {
    const cacheKey = `feed:global:meta:${requesterId}`
    const cached = await getCache(cacheKey)
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as {
          posts: PostWithMeta[]
          nextCursor: string | null
        }
        return parsed
      } catch {
        // Invalid cache — re-fetch from DB
      }
    }
  }

  const posts = await PostModel.find(baseFilter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate('author', 'name username avatar isOnline')
    .lean<IPost[]>()

  const { items, nextCursor } = buildCursorPage(
    posts,
    limit,
    (p) => (p as unknown as { _id: Types.ObjectId })._id.toString()
  )

  const decorated = await decoratePosts(items as unknown as LeanPost[], requesterId)
  const result = { posts: decorated, nextCursor }

  // Cache the first page
  if (!query.cursor) {
    await setCache(
      `feed:global:meta:${requesterId}`,
      JSON.stringify(result),
      env.FEED_CACHE_TTL
    )
  }

  return result
}

async function getFollowingFeed(
  requesterId: string,
  baseFilter: Record<string, unknown>,
  limit: number
): Promise<{ posts: PostWithMeta[]; nextCursor: string | null }> {
  const follows = await FollowModel.find({ follower: requesterId })
    .select('following')
    .lean()

  const followingIds = follows.map((f) => f.following)
  if (!followingIds.length) {
    return { posts: [], nextCursor: null }
  }

  const filter = { ...baseFilter, author: { $in: followingIds } }

  const posts = await PostModel.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate('author', 'name username avatar isOnline')
    .lean<IPost[]>()

  const { items, nextCursor } = buildCursorPage(
    posts,
    limit,
    (p) => (p as unknown as { _id: Types.ObjectId })._id.toString()
  )

  const decorated = await decoratePosts(items as unknown as LeanPost[], requesterId)
  return { posts: decorated, nextCursor }
}

// ── Create ────────────────────────────────────────────────────────────────────

export async function createPost(
  authorId: string,
  input: CreatePostInput
): Promise<PostWithMeta> {
  const tags = extractTags(input.content)

  const [post] = await Promise.all([
    PostModel.create({
      author: authorId,
      content: input.content,
      images: input.images ?? [],
      tags,
    }),
    UserModel.findByIdAndUpdate(authorId, { $inc: { postCount: 1 } }).lean(),
  ])

  // Invalidate global feed cache
  await invalidateGlobalFeedCache()

  const populatedLean = await PostModel.findById(post._id)
    .populate('author', 'name username avatar isOnline')
    .lean()

  if (!populatedLean) throw new AppError('Post creation failed', 500)

  const decorated = (
    await decoratePosts([populatedLean as unknown as LeanPost], authorId)
  )[0]

  // Add to Redis sorted-set feed cache (score = ms timestamp)
  await addPostToFeedCache(
    JSON.stringify(decorated),
    post.createdAt.getTime()
  )

  // Broadcast to all /feed subscribers
  emitNewPost(decorated)

  return decorated
}

// ── Soft Delete ───────────────────────────────────────────────────────────────

export async function deletePost(
  postId: string,
  requesterId: string
): Promise<void> {
  const post = await PostModel.findOne({
    _id: postId,
    isDeleted: false,
  }).lean()

  if (!post) throw new AppError('Post not found', 404)

  const p = post as unknown as { author: Types.ObjectId }
  if (p.author.toString() !== requesterId) {
    throw new AppError('Forbidden', 403)
  }

  await Promise.all([
    PostModel.findByIdAndUpdate(postId, {
      isDeleted: true,
      deletedAt: new Date(),
    }).lean(),
    LikeModel.deleteMany({ post: postId }),
    BookmarkModel.deleteMany({ post: postId }),
    UserModel.findByIdAndUpdate(requesterId, { $inc: { postCount: -1 } }).lean(),
    invalidateGlobalFeedCache(),
  ])
}

// ── Like / Unlike ─────────────────────────────────────────────────────────────

export async function likePost(
  postId: string,
  userId: string
): Promise<{ likes: number }> {
  const post = await PostModel.findOne({ _id: postId, isDeleted: false }).lean()
  if (!post) throw new AppError('Post not found', 404)

  const lp = post as unknown as {
    author: Types.ObjectId
    likes: number
    _id: Types.ObjectId
  }

  // Idempotent — unique index on (user, post) enforces this at DB level
  const existing = await LikeModel.findOne({ user: userId, post: postId }).lean()
  if (existing) throw new AppError('Already liked', 409)

  const [, updated] = await Promise.all([
    LikeModel.create({ user: userId, post: postId }),
    PostModel.findByIdAndUpdate(postId, { $inc: { likes: 1 } }, { new: true }).lean(),
  ])

  const likes = (updated as unknown as { likes: number } | null)?.likes ?? lp.likes + 1

  // Notify post author (skip self-like)
  if (lp.author.toString() !== userId) {
    const notification = await NotificationModel.create({
      recipient: lp.author,
      sender:    userId,
      type:      'like',
      post:      postId,
      content:   'liked your post',
    })
    const populated = await notification.populate('sender', 'name username avatar')
    emitNotification(lp.author.toString(), populated.toJSON())
    emitNewLike(lp.author.toString(), {
      postId,
      likes,
      likerId: userId,
    })
  }

  return { likes }
}

export async function unlikePost(
  postId: string,
  userId: string
): Promise<{ likes: number }> {
  const result = await LikeModel.findOneAndDelete({ user: userId, post: postId }).lean()
  if (!result) throw new AppError('You have not liked this post', 404)

  const updated = await PostModel.findByIdAndUpdate(
    postId,
    { $inc: { likes: -1 } },
    { new: true }
  ).lean()

  return { likes: (updated as unknown as { likes: number } | null)?.likes ?? 0 }
}

// ── Bookmark / Unbookmark ─────────────────────────────────────────────────────

export async function bookmarkPost(postId: string, userId: string): Promise<void> {
  const post = await PostModel.findOne({ _id: postId, isDeleted: false }).lean()
  if (!post) throw new AppError('Post not found', 404)

  const existing = await BookmarkModel.findOne({ user: userId, post: postId }).lean()
  if (existing) throw new AppError('Already bookmarked', 409)

  await BookmarkModel.create({ user: userId, post: postId })
}

export async function removeBookmark(postId: string, userId: string): Promise<void> {
  const result = await BookmarkModel.findOneAndDelete({
    user: userId,
    post: postId,
  }).lean()
  if (!result) throw new AppError('Bookmark not found', 404)
}

export async function getBookmarks(userId: string): Promise<PostWithMeta[]> {
  const bookmarks = await BookmarkModel.find({ user: userId })
    .sort({ createdAt: -1 })
    .populate({
      path: 'post',
      match: { isDeleted: false },
      populate: { path: 'author', select: 'name username avatar isOnline' },
    })
    .lean()

  const posts = bookmarks
    .map((b) => b.post)
    .filter(Boolean) as unknown as LeanPost[]

  return decoratePosts(posts, userId)
}

// ── User posts (profile) ──────────────────────────────────────────────────────

export async function getUserPosts(
  profileUserId: string,
  requesterId: string,
  cursor?: string
): Promise<{ posts: PostWithMeta[]; nextCursor: string | null }> {
  const filter: Record<string, unknown> = {
    author: profileUserId,
    isDeleted: false,
    ...cursorFilter(cursor),
  }

  const posts = await PostModel.find(filter)
    .sort({ _id: -1 })
    .limit(21)
    .populate('author', 'name username avatar isOnline')
    .lean<IPost[]>()

  const { items, nextCursor } = buildCursorPage(
    posts,
    20,
    (p) => (p as unknown as { _id: Types.ObjectId })._id.toString()
  )

  const decorated = await decoratePosts(
    items as unknown as LeanPost[],
    requesterId
  )

  return { posts: decorated, nextCursor }
}

export async function sharePost(postId: string): Promise<number> {
  const post = await PostModel.findByIdAndUpdate(
    postId,
    { $inc: { shares: 1 } },
    { new: true }
  ).lean()

  if (!post) throw new AppError('Post not found', 404)

  return (post as unknown as { shares: number }).shares
}
