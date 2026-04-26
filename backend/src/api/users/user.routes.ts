import { Router } from 'express'
import * as ctrl from './user.controller'
import { authenticate } from '../../middleware/auth.middleware'

const router = Router()

router.get('/suggestions',       authenticate, ctrl.suggestions)
router.get('/me/badges',         authenticate, ctrl.getBadges)
router.get('/:id',               authenticate, ctrl.getUser)
router.post('/:id/follow',       authenticate, ctrl.follow)
router.delete('/:id/follow',     authenticate, ctrl.unfollow)
router.get('/:id/followers',     authenticate, ctrl.followers)
router.get('/:id/following',     authenticate, ctrl.following)
router.post('/:id/block',        authenticate, ctrl.block)
router.delete('/:id/block',      authenticate, ctrl.unblock)

export default router
