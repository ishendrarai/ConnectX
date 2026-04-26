import { Router } from 'express'
import * as ctrl from './post.controller'
import { authenticate } from '../../middleware/auth.middleware'
import { validate, validateQuery } from '../../middleware/validate.middleware'
import { createPostSchema, feedQuerySchema } from './post.validation'

const router = Router()

// All post routes require authentication
router.use(authenticate)

// Static routes MUST come before dynamic /:id routes
router.get  ('/bookmarks',               ctrl.getBookmarks)
router.get  ('/user/:userId',            ctrl.getUserPosts)

// Feed & create
router.get  ('/',                        validateQuery(feedQuerySchema), ctrl.getFeed)
router.post ('/',                        validate(createPostSchema),     ctrl.createPost)

// Dynamic post routes
router.delete('/:id',                    ctrl.deletePost)
router.post  ('/:id/like',               ctrl.likePost)
router.delete('/:id/like',              ctrl.unlikePost)
router.post  ('/:id/bookmark',           ctrl.bookmarkPost)
router.delete('/:id/bookmark',          ctrl.removeBookmark)
router.post  ('/:id/share',              ctrl.sharePost)

export default router
