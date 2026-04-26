/**
 * Seed script — populates the database with sample data for development.
 * Run: npm run seed
 */
import 'express-async-errors'
import dotenv from 'dotenv'
import path from 'path'
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { env } from '../config/env'
import { UserModel } from '../api/auth/auth.model'
import { PostModel } from '../api/posts/post.model'
import { logger } from './logger'

async function seed(): Promise<void> {
  await mongoose.connect(env.MONGO_URI)
  logger.info('Connected to MongoDB for seeding…')

  // Clear existing data
  await UserModel.deleteMany({})
  await PostModel.deleteMany({})

  const passwordHash = await bcrypt.hash('Password123!', 12)

  const users = await UserModel.insertMany([
    {
      name: 'Alex Rivera',
      username: 'arivera_design',
      email: 'alex@connectx.io',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face',
      bio: 'Digital Architect & Product Designer. Crafting seamless experiences at the intersection of technology and human connection.',
      location: 'San Francisco, CA',
      website: 'alexrivera.io',
    },
    {
      name: 'Sarah Chen',
      username: 'sarahc_design',
      email: 'sarah@connectx.io',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop&crop=face',
      bio: 'UX researcher and design strategist.',
    },
    {
      name: 'Jordan Smith',
      username: 'jsmith_tech',
      email: 'jordan@connectx.io',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&h=80&fit=crop&crop=face',
      bio: 'Full-stack engineer. TypeScript evangelist.',
    },
    {
      name: 'Elena Rodriguez',
      username: 'elena_vision',
      email: 'elena@connectx.io',
      password: passwordHash,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop&crop=face',
      bio: 'Creative director and brand strategist.',
    },
  ])

  const [alex, sarah, jordan, elena] = users

  await PostModel.insertMany([
    {
      author: alex._id,
      content: 'Just finished building the new layout for ConnectX. The transition to React 18 concurrent features has been a game changer for performance. What do you all think about the new UI? 🚀',
      images: ['https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&h=400&fit=crop'],
      likes: 1200,
      comments: 48,
      shares: 124,
      createdAt: new Date(Date.now() - 2 * 3600 * 1000),
    },
    {
      author: sarah._id,
      content: 'Deeply inspired by the minimalist aesthetic trends for 2024. Clean lines, functional whitespace, and high-contrast typography are making a huge comeback.',
      likes: 856,
      comments: 12,
      shares: 32,
      createdAt: new Date(Date.now() - 4 * 3600 * 1000),
    },
    {
      author: jordan._id,
      content: "Don't forget to take breaks. Your productivity is a marathon, not a sprint. Step away from the screen for 10 minutes every hour.",
      likes: 2100,
      comments: 156,
      shares: 410,
      createdAt: new Date(Date.now() - 8 * 3600 * 1000),
    },
    {
      author: elena._id,
      content: 'Just shipped a massive performance update. 40% reduction in bundle size and 60% faster initial load. The devil is in the details. 🔥 #WebPerf #React',
      likes: 3200,
      comments: 89,
      shares: 267,
      createdAt: new Date(Date.now() - 10 * 3600 * 1000),
    },
    {
      author: alex._id,
      content: "The best designs aren't noticed; they're felt. Simplicity is the ultimate sophistication in the digital age.",
      likes: 842,
      comments: 12,
      shares: 89,
      createdAt: new Date(Date.now() - 5 * 3600 * 1000),
    },
  ])

  logger.info(`✅  Seeded ${users.length} users and 5 posts`)
  logger.info('   Login credentials (all users share same password):')
  logger.info('   Email: alex@connectx.io | Password: Password123!')
  logger.info('   Email: sarah@connectx.io | Password: Password123!')

  await mongoose.disconnect()
}

seed().catch((err) => {
  logger.error('Seed failed:', err)
  process.exit(1)
})
