/**
 * src/api/follows/follow.routes.ts
 * Follow / Unfollow routes.
 *
 * POST   /api/v1/follows/:id  — follow a user
 * DELETE /api/v1/follows/:id  — unfollow a user
 */

import { Router } from 'express'
import * as ctrl from './follow.controller'
import { authenticate } from '../../middleware/auth.middleware'

const router = Router()

router.use(authenticate)

router.post('/:id',   ctrl.followUser)
router.delete('/:id', ctrl.unfollowUser)

export default router
