import dotenv from 'dotenv'
import path from 'path'

// Load .env before importing anything else
dotenv.config({ path: path.resolve(__dirname, '../.env') })

import http from 'http'
import app from './app'
import { env } from './config/env'
import { connectDB } from './config/db'
import { connectRedis, getRedis } from './config/redis'
import { initSocket } from './lib/socket'
import { logger } from './lib/logger'

async function bootstrap(): Promise<void> {
  // 1. Connect databases
  await connectDB()
  await connectRedis()

  // 2. Create HTTP server and attach Socket.io
  const httpServer = http.createServer(app)
  await initSocket(httpServer)

  // 3. Start listening
  httpServer.listen(env.PORT, () => {
    logger.info(`🚀  ConnectX API running on http://localhost:${env.PORT}`)
    logger.info(`   Environment : ${env.NODE_ENV}`)
    logger.info(`   Client origin: ${env.CLIENT_ORIGIN}`)
  })

  // ── Graceful shutdown ──────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received — shutting down gracefully…`)

    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve())
    })

    const redis = getRedis()
    if (redis) await redis.quit()

    const mongoose = await import('mongoose')
    await mongoose.default.disconnect()

    logger.info('Graceful shutdown complete')
    process.exit(0)
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT',  () => shutdown('SIGINT'))

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection:', reason)
  })
}

bootstrap().catch((err) => {
  logger.error('Bootstrap failed:', err)
  process.exit(1)
})
