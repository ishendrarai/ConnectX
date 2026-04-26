import { Router } from 'express'
import * as ctrl from './message.controller'
import { authenticate } from '../../middleware/auth.middleware'

const router = Router()

router.use(authenticate)

router.get('/conversations', ctrl.getConversations)
router.post('/conversations/:id/accept', ctrl.acceptConversation)
router.post('/conversations/:id/reject', ctrl.rejectConversation)
router.delete('/conversations/:id', ctrl.deleteConversation)
router.get('/:userId', ctrl.getMessages)
router.post('/:userId', ctrl.sendMessage)

export default router
