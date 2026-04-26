/**
 * src/config/redis.ts
 * Redis client singleton with:
 *  - Token blacklisting (bl:<jti> keys)
 *  - Generic get/set/del cache helpers
 *  - Sorted-set feed cache (ZADD / ZREVRANGEBYSCORE)
 *  - Graceful degradation if Redis is unavailable
 */

import Redis from 'ioredis'
import { env } from './env'
import { logger } from '../lib/logger'

let redisClient: Redis | null = null

// ── Singleton access ─────────────────────────────────────────────────────────

export function getRedis(): Redis | null {
  return redisClient
}

/** Create a *duplicate* connection for the Socket.io Redis adapter pub/sub. */
export function createRedisClient(): Redis | null {
  if (!env.REDIS_URL) return null
  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null, // let ioredis handle internally, no throw
    enableReadyCheck: false,
    lazyConnect: true,          // don't auto-connect — avoids immediate error burst
    retryStrategy: () => null,  // fail fast, no reconnect loop
  })
  // MUST attach error handler before any connect attempt
  // otherwise Node.js throws an unhandled 'error' event
  client.on('error', (err) => {
    logger.warn('Redis adapter client error (non-fatal):', err.message)
  })
  return client
}

// ── Connect ──────────────────────────────────────────────────────────────────

export async function connectRedis(): Promise<void> {
  if (!env.REDIS_URL) {
    logger.warn('⚠️   REDIS_URL not set — caching and token blacklisting disabled')
    return
  }

  redisClient = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 0,
    enableReadyCheck: false,
    lazyConnect: true,
    retryStrategy: () => null, // fail fast — don't auto-reconnect
  })

  redisClient.on('error', (err) => {
    logger.warn('Redis error (non-fatal):', err.message)
  })

  try {
    await redisClient.connect()
    logger.info('✅  Redis connected')
  } catch (err) {
    logger.warn('⚠️   Redis unavailable — caching disabled:', (err as Error).message)
    redisClient = null
  }
}

// ── Generic cache helpers ─────────────────────────────────────────────────────

export async function setCache(
  key: string,
  value: string,
  ttlSeconds: number
): Promise<void> {
  if (!redisClient) return
  try {
    await redisClient.set(key, value, 'EX', ttlSeconds)
  } catch {
    // Non-fatal — cache miss is acceptable
  }
}

export async function getCache(key: string): Promise<string | null> {
  if (!redisClient) return null
  try {
    return await redisClient.get(key)
  } catch {
    return null
  }
}

export async function delCache(key: string): Promise<void> {
  if (!redisClient) return
  try {
    await redisClient.del(key)
  } catch {
    // Non-fatal
  }
}

/** Delete all keys matching a pattern (scan-based, safe for large key spaces). */
export async function delCacheByPattern(pattern: string): Promise<void> {
  if (!redisClient) return
  try {
    let cursor = '0'
    do {
      const [nextCursor, keys] = await redisClient.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100
      )
      cursor = nextCursor
      if (keys.length) await redisClient.del(...keys)
    } while (cursor !== '0')
  } catch {
    // Non-fatal
  }
}

// ── Token blacklist ───────────────────────────────────────────────────────────

export async function blacklistToken(
  jti: string,
  ttlSeconds: number
): Promise<void> {
  if (!redisClient) return
  try {
    await redisClient.set(`bl:${jti}`, '1', 'EX', ttlSeconds)
  } catch {
    // Non-fatal
  }
}

export async function isTokenBlacklisted(jti: string): Promise<boolean> {
  if (!redisClient) return false
  try {
    const val = await redisClient.get(`bl:${jti}`)
    return val === '1'
  } catch {
    return false
  }
}

// ── Sorted-set feed cache ─────────────────────────────────────────────────────
// Key: feed:global     — sorted set of post JSON blobs, scored by timestamp ms
// Key: feed:user:<id>  — personalised feed (following)

const FEED_KEY_GLOBAL = 'feed:global'
const FEED_KEY_USER   = (userId: string) => `feed:user:${userId}`
const FEED_SORTED_SET_MAX_SIZE = 200 // cap to prevent unbounded growth

/**
 * Add a post blob to the global feed sorted set (score = ms timestamp).
 * The set is capped at FEED_SORTED_SET_MAX_SIZE entries (oldest evicted).
 */
export async function addPostToFeedCache(
  postJson: string,
  scoreMs: number
): Promise<void> {
  if (!redisClient) return
  try {
    await redisClient.zadd(FEED_KEY_GLOBAL, scoreMs, postJson)
    // Keep set bounded — remove oldest beyond cap
    const size = await redisClient.zcard(FEED_KEY_GLOBAL)
    if (size > FEED_SORTED_SET_MAX_SIZE) {
      await redisClient.zremrangebyrank(
        FEED_KEY_GLOBAL,
        0,
        size - FEED_SORTED_SET_MAX_SIZE - 1
      )
    }
    // TTL refresh on every write
    await redisClient.expire(FEED_KEY_GLOBAL, env.FEED_CACHE_TTL * 10)
  } catch {
    // Non-fatal
  }
}

/**
 * Retrieve the N most-recent post blobs from the global feed sorted set.
 */
export async function getGlobalFeedFromCache(
  limit: number
): Promise<string[]> {
  if (!redisClient) return []
  try {
    // ZREVRANGE returns highest-score (newest) first
    return await redisClient.zrevrange(FEED_KEY_GLOBAL, 0, limit - 1)
  } catch {
    return []
  }
}

/**
 * Invalidate the personalised feed cache for a specific user.
 * Called when a user they follow creates a post.
 */
export async function invalidateUserFeedCache(userId: string): Promise<void> {
  await delCache(FEED_KEY_USER(userId))
}

/**
 * Invalidate the global feed sorted set.
 */
export async function invalidateGlobalFeedCache(): Promise<void> {
  await delCache(FEED_KEY_GLOBAL)
}
