import { Router } from 'express'
import * as ctrl from './auth.controller'
import { validate } from '../../middleware/validate.middleware'
import { authenticate } from '../../middleware/auth.middleware'
import { authRateLimiter } from '../../middleware/rateLimiter.middleware'
import { loginSchema, registerSchema, updateProfileSchema } from './auth.validation'

const router = Router()

router.post('/register', authRateLimiter, validate(registerSchema), ctrl.register)
router.post('/login',    authRateLimiter, validate(loginSchema),    ctrl.login)
router.post('/refresh',  authRateLimiter,                           ctrl.refresh)
router.post('/logout',   authenticate,                              ctrl.logout)
router.get ('/me',       authenticate,                              ctrl.getMe)
router.put ('/me',       authenticate, validate(updateProfileSchema), ctrl.updateMe)

export default router
