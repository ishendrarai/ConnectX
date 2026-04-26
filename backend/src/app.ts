/**
 * src/app.ts
 * Express application factory.
 *
 * Middleware order (per spec):
 *  1. helmet
 *  2. cors
 *  3. mongoSanitize
 *  4. xss-clean
 *  5. hpp
 *  6. cookie-parser
 *  7. JSON / urlencoded parser
 *  8. rate limiter
 *  9. request logger (morgan → winston)
 * 10. health check
 * 11. API routes
 * 12. 404 handler
 * 13. global error handler
 */

import 'express-async-errors'
import express          from 'express'
import cors             from 'cors'
import helmet           from 'helmet'
import morgan           from 'morgan'
import cookieParser     from 'cookie-parser'
import mongoSanitize    from 'express-mongo-sanitize'
import xssClean         from 'xss-clean'
import hpp              from 'hpp'

import { env }                                    from './config/env'
import { logger }                                 from './lib/logger'
import { errorHandler, notFoundHandler }          from './middleware/error.middleware'
import { apiRateLimiter }                         from './middleware/rateLimiter.middleware'
import { sendSuccess }                            from './utils/response'

import authRoutes         from './api/auth/auth.routes'
import userRoutes         from './api/users/user.routes'
import postRoutes         from './api/posts/post.routes'
import followRoutes       from './api/follows/follow.routes'
import notificationRoutes from './api/notifications/notification.routes'
import discoverRoutes     from './api/discover/discover.routes'
import commentRoutes      from './api/comments/comment.routes'
import messageRoutes      from './api/messages/message.routes'
import supportRoutes      from './api/support/support.routes'

const app = express()

// ── 1. Helmet — HTTP security headers ────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: env.NODE_ENV === 'production',
  })
)

// ── 2. CORS ───────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// ── 3. NoSQL Injection protection ─────────────────────────────────────────────
app.use(mongoSanitize({ replaceWith: '_' }))

// ── 4. XSS protection ────────────────────────────────────────────────────────
app.use(xssClean())

// ── 5. HTTP Parameter Pollution ───────────────────────────────────────────────
app.use(hpp())

// ── 6. Cookie parser ─────────────────────────────────────────────────────────
app.use(cookieParser())

// ── 7. Body parsers ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// ── 8. Rate limiter on all /api/v1 routes ─────────────────────────────────────
app.use('/api/v1', apiRateLimiter)

// ── 9. HTTP request logger (morgan → winston) ────────────────────────────────
app.use(
  morgan('dev', {
    stream: { write: (msg) => logger.http(msg.trim()) },
    skip: () => env.NODE_ENV === 'test',
  })
)

// ── 10. Health check ──────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  sendSuccess(
    res,
    {
      status: 'ok',
      env: env.NODE_ENV,
      ts: new Date().toISOString(),
      uptime: process.uptime(),
    },
    200,
    'ConnectX API is healthy'
  )
})

// ── 11. API routes ────────────────────────────────────────────────────────────
app.use('/api/v1/auth',          authRoutes)
app.use('/api/v1/users',         userRoutes)
app.use('/api/v1/posts',         postRoutes)
app.use('/api/v1/follows',       followRoutes)
app.use('/api/v1/notifications', notificationRoutes)
app.use('/api/v1/comments',      commentRoutes)
app.use('/api/v1/messages',      messageRoutes)
app.use('/api/v1/support',       supportRoutes)
app.use('/api/v1',               discoverRoutes)

// ── 12 & 13. Error handling ───────────────────────────────────────────────────
app.use(notFoundHandler)
app.use(errorHandler)

export default app
