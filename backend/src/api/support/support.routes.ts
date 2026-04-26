import { Router } from 'express'
import * as ctrl from './support.controller'

const router = Router()

// Public route for contact form (does not strictly require authentication)
router.post('/contact', ctrl.createTicket)

export default router
