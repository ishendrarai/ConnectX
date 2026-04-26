import { Router } from 'express'
import * as ctrl from './comment.controller'
import { authenticate } from '../../middleware/auth.middleware'

const router = Router()

router.use(authenticate)

// Posts -> Comments (mounted on /api/v1/posts/:id/comments ideally, but we'll mount on /api/v1/comments and /api/v1/posts/:id/comments depending on how we set up the main router)
// For simplicity, we can mount this router at /api/v1/comments, but handle the post endpoints here too.
// Wait, it's cleaner to mount the post endpoints in post.routes.ts and just import the comment controller there.
// Or we can just mount comment router on /api/v1/comments and do:
// router.get('/post/:id', ctrl.getComments)
// router.post('/post/:id', ctrl.createComment)
// router.delete('/:id', ctrl.deleteComment)

router.get('/user/:id', ctrl.getUserComments)
router.get('/post/:id', ctrl.getComments)
router.post('/post/:id', ctrl.createComment)
router.delete('/:id', ctrl.deleteComment)

export default router
