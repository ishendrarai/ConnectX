/**
 * src/api/users/user.service.ts
 * User business logic.
 *
 * Uses:
 *  - .lean() on all read queries
 *  - Promise.all for parallel DB ops
 *  - Denormalized counters (followersCount, followingCount) — no embedded arrays
 */

import { Types } from 'mongoose'
import { UserModel, IUser } from '../auth/auth.model'
import { FollowModel } from '../follows/follow.model'
import { AppError } from '../../middleware/error.middleware'
import { emitNotification } from '../../lib/socket'
import { NotificationModel } from '../notifications/notification.model'
import { invalidateUserFeedCache } from '../../config/redis'

// ── Profile lookup ────────────────────────────────────────────────────────────

export async function getUserById(
  userId: string,
  requesterId?: string
): Promise<Record<string, unknown>> {
  const [user, followDoc, requester] = await Promise.all([
    UserModel.findById(userId).lean(),
    requesterId && requesterId !== userId
      ? FollowModel.findOne({ follower: requesterId, following: userId })
          .select('_id')
          .lean()
      : Promise.resolve(null),
    requesterId && requesterId !== userId
      ? UserModel.findById(requesterId).select('blockedUsers').lean()
      : Promise.resolve(null)
  ])

  if (!user) throw new AppError('User not found', 404)

  const isBlocked = requester?.blockedUsers?.some((id: any) => id.toString() === userId) || false;

  const u = user as Record<string, unknown>
  return {
    ...u,
    id: (u._id as { toString(): string }).toString(),
    isFollowing: !!followDoc,
    isBlocked
  }
}

export async function getUserByUsername(
  username: string,
  requesterId?: string
): Promise<Record<string, unknown>> {
  const user = await UserModel.findOne({ username: username.toLowerCase() })
    .select('_id')
    .lean()
  if (!user) throw new AppError('User not found', 404)
  return getUserById((user as { _id: { toString(): string } })._id.toString(), requesterId)
}

// ── Follow / Unfollow ─────────────────────────────────────────────────────────

export async function followUser(
  followerId: string,
  targetId: string
): Promise<void> {
  if (followerId === targetId) throw new AppError('Cannot follow yourself', 400)

  const [target, existing] = await Promise.all([
    UserModel.findById(targetId).select('_id').lean(),
    FollowModel.findOne({ follower: followerId, following: targetId })
      .select('_id')
      .lean(),
  ])

  if (!target) throw new AppError('User not found', 404)
  if (existing) throw new AppError('Already following this user', 409)

  await Promise.all([
    FollowModel.create({ follower: followerId, following: targetId }),
    UserModel.findByIdAndUpdate(followerId, { $inc: { followingCount: 1 } }).lean(),
    UserModel.findByIdAndUpdate(targetId,   { $inc: { followersCount: 1 } }).lean(),
    // Invalidate the follower's personalised feed cache
    invalidateUserFeedCache(followerId),
  ])

  // Emit notification (non-blocking)
  const notification = await NotificationModel.create({
    recipient: targetId,
    sender:    followerId,
    type:      'follow',
    content:   'started following you',
  })
  const populated = await notification.populate('sender', 'name username avatar')
  emitNotification(targetId, populated.toJSON())
}

export async function unfollowUser(
  followerId: string,
  targetId: string
): Promise<void> {
  const result = await FollowModel.findOneAndDelete({
    follower:  followerId,
    following: targetId,
  }).lean()

  if (!result) throw new AppError('You are not following this user', 404)

  await Promise.all([
    UserModel.findByIdAndUpdate(followerId, { $inc: { followingCount: -1 } }).lean(),
    UserModel.findByIdAndUpdate(targetId,   { $inc: { followersCount: -1 } }).lean(),
    invalidateUserFeedCache(followerId),
  ])
}

// ── Suggestions ───────────────────────────────────────────────────────────────

export async function getSuggestions(requesterId: string): Promise<IUser[]> {
  const follows = await FollowModel.find({ follower: requesterId })
    .select('following')
    .lean()

  const followingIds = follows.map((f) => f.following)
  // Exclude people already followed + self
  const excludeIds = [...followingIds, new Types.ObjectId(requesterId)]

  const suggestions = await UserModel.aggregate([
    { $match: { _id: { $nin: excludeIds } } },
    { $sample: { size: 5 } },
  ])

  // Aggregation doesn't run virtuals, so map _id to id
  return suggestions.map((u) => ({
    ...u,
    id: u._id.toString(),
  })) as unknown as IUser[]
}

// ── Followers / Following lists ───────────────────────────────────────────────

export async function getFollowers(userId: string): Promise<IUser[]> {
  const follows = await FollowModel.find({ following: userId })
    .populate('follower', 'name username avatar followersCount isOnline')

  return follows.map((f) => f.toJSON().follower) as unknown as IUser[]
}

export async function getFollowing(userId: string): Promise<IUser[]> {
  const follows = await FollowModel.find({ follower: userId })
    .populate('following', 'name username avatar followersCount isOnline')

  return follows.map((f) => f.toJSON().following) as unknown as IUser[]
}

// ── Blocking ──────────────────────────────────────────────────────────────────

export async function blockUser(blockerId: string, targetId: string): Promise<void> {
  if (blockerId === targetId) throw new AppError('Cannot block yourself', 400)

  const target = await UserModel.findById(targetId).select('_id').lean()
  if (!target) throw new AppError('User not found', 404)

  // Add to blocked list
  await UserModel.findByIdAndUpdate(blockerId, {
    $addToSet: { blockedUsers: targetId }
  })

  // Find and remove mutual follows, then update counters
  const deletedFollows = await FollowModel.find({
    $or: [
      { follower: blockerId, following: targetId },
      { follower: targetId,  following: blockerId },
    ]
  }).lean()

  if (deletedFollows.length > 0) {
    await FollowModel.deleteMany({
      $or: [
        { follower: blockerId, following: targetId },
        { follower: targetId,  following: blockerId },
      ]
    })

    // Adjust counters for each removed follow
    const updates: Promise<unknown>[] = []
    for (const f of deletedFollows) {
      const followerId = f.follower.toString()
      const followingId = f.following.toString()
      updates.push(
        UserModel.findByIdAndUpdate(followerId, { $inc: { followingCount: -1 } }).lean(),
        UserModel.findByIdAndUpdate(followingId, { $inc: { followersCount: -1 } }).lean(),
      )
    }
    await Promise.all(updates)

    // Invalidate feed caches for both users
    await Promise.all([
      invalidateUserFeedCache(blockerId),
      invalidateUserFeedCache(targetId),
    ])
  }
}

export async function unblockUser(blockerId: string, targetId: string): Promise<void> {
  await UserModel.findByIdAndUpdate(blockerId, {
    $pull: { blockedUsers: targetId }
  })
}

export async function getBadges(userId: string): Promise<{ notifications: number; messages: number }> {
  const [unreadNotifications, conversationsDocs] = await Promise.all([
    NotificationModel.countDocuments({ recipient: userId, read: false }),
    import('../messages/conversation.model').then(m => 
      m.ConversationModel.find({ participants: userId }).populate('lastMessage')
    )
  ])

  let unreadMessages = 0
  conversationsDocs.forEach(c => {
    const lastMsg: any = c.lastMessage
    if (lastMsg && lastMsg.sender?.toString() !== userId && !lastMsg.read) {
      unreadMessages++
    }
  })

  return { notifications: unreadNotifications, messages: unreadMessages }
}
