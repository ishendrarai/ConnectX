import { Router } from 'express'
import * as ctrl from './notification.controller'
import { authenticate } from '../../middleware/auth.middleware'

const router = Router()

router.use(authenticate)

router.get  ('/',              ctrl.getNotifications)
router.put  ('/read-all',      ctrl.markAllAsRead)
router.put  ('/:id/read',      ctrl.markAsRead)
router.delete('/:id',          ctrl.deleteNotification)

export default router
