/**
 * src/api/follows/follow.controller.ts
 * HTTP controllers for the Follow resource.
 */

import { Request, Response } from 'express'
import * as userService from '../users/user.service'
import type { AuthRequest } from '../../middleware/auth.middleware'
import { sendSuccess } from '../../utils/response'

export async function followUser(req: Request, res: Response): Promise<void> {
  await userService.followUser((req as AuthRequest).userId, req.params.id)
  sendSuccess(res, undefined, 200, 'Followed successfully')
}

export async function unfollowUser(req: Request, res: Response): Promise<void> {
  await userService.unfollowUser((req as AuthRequest).userId, req.params.id)
  sendSuccess(res, undefined, 200, 'Unfollowed successfully')
}
