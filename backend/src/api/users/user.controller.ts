/**
 * src/api/users/user.controller.ts
 * HTTP handlers for user endpoints.
 */

import { Request, Response } from 'express'
import * as userService from './user.service'
import type { AuthRequest } from '../../middleware/auth.middleware'
import { sendSuccess } from '../../utils/response'

export async function getUser(req: Request, res: Response): Promise<void> {
  const requesterId = (req as AuthRequest).userId
  const { id } = req.params
  const isObjectId = /^[a-f\d]{24}$/i.test(id)

  const user = isObjectId
    ? await userService.getUserById(id, requesterId)
    : await userService.getUserByUsername(id, requesterId)

  sendSuccess(res, { user }, 200, 'User fetched')
}

export async function follow(req: Request, res: Response): Promise<void> {
  await userService.followUser((req as AuthRequest).userId, req.params.id)
  sendSuccess(res, undefined, 200, 'Followed successfully')
}

export async function unfollow(req: Request, res: Response): Promise<void> {
  await userService.unfollowUser((req as AuthRequest).userId, req.params.id)
  sendSuccess(res, undefined, 200, 'Unfollowed successfully')
}

export async function suggestions(req: Request, res: Response): Promise<void> {
  const rawUsers = await userService.getSuggestions((req as AuthRequest).userId)
  const users = (rawUsers as unknown as Record<string, unknown>[]).map((u) => ({
    ...u,
    id: (u._id as { toString(): string })?.toString() ?? u.id,
  }))
  sendSuccess(res, { users }, 200, 'Suggestions fetched')
}

export async function followers(req: Request, res: Response): Promise<void> {
  const users = await userService.getFollowers(req.params.id)
  sendSuccess(res, { users }, 200, 'Followers fetched')
}

export async function following(req: Request, res: Response): Promise<void> {
  const users = await userService.getFollowing(req.params.id)
  sendSuccess(res, { users }, 200, 'Following fetched')
}

export async function block(req: Request, res: Response): Promise<void> {
  await userService.blockUser((req as AuthRequest).userId, req.params.id)
  sendSuccess(res, undefined, 200, 'User blocked successfully')
}

export async function unblock(req: Request, res: Response): Promise<void> {
  await userService.unblockUser((req as AuthRequest).userId, req.params.id)
  sendSuccess(res, undefined, 200, 'User unblocked successfully')
}

export async function getBadges(req: Request, res: Response): Promise<void> {
  const badges = await userService.getBadges((req as AuthRequest).userId)
  sendSuccess(res, { badges }, 200, 'Badges fetched')
}
