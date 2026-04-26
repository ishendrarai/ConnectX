import mongoose from 'mongoose'
import { env } from './env'
import { logger } from '../lib/logger'

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(env.MONGO_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    })
    logger.info('✅  MongoDB connected')
  } catch (err) {
    logger.error('❌  MongoDB connection error:', err)
    process.exit(1)
  }
}

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected')
})
