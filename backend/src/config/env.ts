/**
 * src/config/env.ts
 * Environment variable validation via Zod — fails fast on startup if misconfigured.
 */

import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000').transform(Number),

  // ── MongoDB ──────────────────────────────────────────────────────────────
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

  // ── Redis ────────────────────────────────────────────────────────────────
  REDIS_URL: z.string().optional(),

  // ── JWT ──────────────────────────────────────────────────────────────────
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // ── Security / Hashing ──────────────────────────────────────────────────
  /** bcrypt cost factor — 12 is production default */
  BCRYPT_ROUNDS: z.string().default('12').transform(Number),

  // ── CORS ─────────────────────────────────────────────────────────────────
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),

  // ── Cache TTLs (seconds) ─────────────────────────────────────────────────
  /** Feed global TTL */
  FEED_CACHE_TTL: z.string().default('60').transform(Number),
  /** Socket.io Redis adapter publish channel prefix */
  SOCKET_REDIS_PREFIX: z.string().default('socket.io'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('❌  Environment variable validation failed:')
  parsed.error.issues.forEach((issue) => {
    console.error(`   ${issue.path.join('.')}: ${issue.message}`)
  })
  process.exit(1)
}

export const env = parsed.data
export type Env = typeof parsed.data
