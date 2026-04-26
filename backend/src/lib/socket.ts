/**
 * src/lib/socket.ts
 * Socket.io server with:
 *  - Redis adapter for horizontal scaling (50k+ concurrent users)
 *  - JWT auth middleware on every namespace
 *  - /feed namespace — broadcasts new_post events
 *  - /notifications namespace — targeted user notifications
 *  - Named events: new_post | new_like | new_follower | notification
 */

import { Server as HttpServer }       from 'http'
import { Server as SocketIOServer, Socket } from 'socket.io'
import { createAdapter }              from '@socket.io/redis-adapter'
import { env }                        from '../config/env'
import { createRedisClient, getRedis } from '../config/redis'
import { verifyAccessToken }          from './jwt'
import { logger }                     from './logger'

type AuthSocket = Socket & { userId: string }

let io: SocketIOServer | null = null

// ── Initialise ───────────────────────────────────────────────────────────────

export async function initSocket(httpServer: HttpServer): Promise<SocketIOServer> {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    },
    // Increase ping interval for large deployments
    pingInterval: 25_000,
    pingTimeout: 60_000,
  })

  // ── Redis adapter (horizontal scaling) ─────────────────────────────────────
  // ONLY attach the adapter if Redis is confirmed available.
  // getRedis() returns null when connectRedis() failed — in that case we skip
  // the adapter entirely to prevent unhandled rejections from the pub/sub clients.
  const mainRedis = getRedis()
  if (env.REDIS_URL && mainRedis) {
    const pubClient = createRedisClient()
    const subClient = createRedisClient()

    if (pubClient && subClient) {
      try {
        // Connect pub/sub clients before handing them to the adapter
        await Promise.all([pubClient.connect(), subClient.connect()])
        io.adapter(createAdapter(pubClient, subClient))
        logger.info('✅  Socket.io Redis adapter attached')
      } catch (err) {
        logger.warn('⚠️   Socket.io Redis adapter failed — running single-node:', (err as Error).message)
        pubClient.disconnect()
        subClient.disconnect()
      }
    }
  } else {
    logger.warn('⚠️   Socket.io running WITHOUT Redis adapter (no Redis / single-node mode)')
  }

  // ── /feed namespace ─────────────────────────────────────────────────────────
  const feedNS = io.of('/feed')
  feedNS.use(socketAuthMiddleware)

  feedNS.on('connection', (socket: Socket) => {
    const { userId } = socket as AuthSocket
    void socket.join(`user:${userId}`)
    logger.debug(`[/feed] connected: ${userId}`)

    socket.on('disconnect', (reason) => {
      logger.debug(`[/feed] disconnected: ${userId} (${reason})`)
    })
  })

  // ── /notifications namespace ────────────────────────────────────────────────
  const notifNS = io.of('/notifications')
  notifNS.use(socketAuthMiddleware)

  notifNS.on('connection', (socket: Socket) => {
    const { userId } = socket as AuthSocket
    void socket.join(`user:${userId}`)
    logger.debug(`[/notifications] connected: ${userId}`)

    socket.on('disconnect', (reason) => {
      logger.debug(`[/notifications] disconnected: ${userId} (${reason})`)
    })
  })

  // ── /chat namespace ─────────────────────────────────────────────────────────
  const chatNS = io.of('/chat')
  chatNS.use(socketAuthMiddleware)

  chatNS.on('connection', (socket: Socket) => {
    const { userId } = socket as AuthSocket
    void socket.join(`user:${userId}`)
    logger.debug(`[/chat] connected: ${userId}`)

    socket.on('disconnect', (reason) => {
      logger.debug(`[/chat] disconnected: ${userId} (${reason})`)
    })
  })

  logger.info('✅  Socket.io initialized (namespaces: /feed, /notifications, /chat)')
  return io
}

// ── Public emit helpers ──────────────────────────────────────────────────────

/** Broadcast a new post to every client in the /feed namespace. */
export function emitNewPost(post: unknown): void {
  if (!io) return
  io.of('/feed').emit('new_post', post)
}

/**
 * Emit a like event to the post author's room.
 * Event name: `new_like`
 */
export function emitNewLike(
  authorId: string,
  payload: { postId: string; likes: number; likerId: string }
): void {
  if (!io) return
  io.of('/feed').to(`user:${authorId}`).emit('new_like', payload)
}

/**
 * Emit a notification to a specific user's /notifications room.
 * Event name: `notification` (wraps new_follower, new_like, etc.)
 */
export function emitNotification(userId: string, notification: unknown): void {
  if (!io) return
  io.of('/notifications').to(`user:${userId}`).emit('notification', notification)
}

/**
 * Emit a new message to a specific user's /chat room.
 * Event name: `new_message`
 */
export function emitNewMessage(userId: string, message: unknown): void {
  if (!io) return
  io.of('/chat').to(`user:${userId}`).emit('new_message', message)
}

/** Return the underlying io instance (for advanced usage). */
export function getIO(): SocketIOServer {
  if (!io) throw new Error('Socket.io not initialized — call initSocket() first')
  return io
}

// ── Auth middleware ──────────────────────────────────────────────────────────

function socketAuthMiddleware(
  socket: Socket,
  next: (err?: Error) => void
): void {
  const token =
    (socket.handshake.auth?.token as string | undefined) ??
    socket.handshake.headers?.authorization?.split(' ')[1]

  if (!token) {
    return next(new Error('Authentication required'))
  }

  try {
    const payload = verifyAccessToken(token)
    ;(socket as AuthSocket).userId = payload.sub
    next()
  } catch {
    next(new Error('Invalid or expired token'))
  }
}
