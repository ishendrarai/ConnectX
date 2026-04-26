/**
 * src/__tests__/auth.test.ts
 * Integration tests for the authentication API.
 *
 * Uses:
 *  - mongodb-memory-server  — in-memory MongoDB (no real DB needed)
 *  - ioredis-mock           — in-memory Redis mock (no real Redis needed)
 *  - supertest              — HTTP layer testing
 *  - jest                   — test runner
 */

import 'express-async-errors'
import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import { jest, describe, it, expect, beforeAll, afterAll, afterEach } from '@jest/globals'

// ── Redis mock MUST be set before any import that reads ioredis ───────────────
jest.mock('ioredis', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { default: RedisMock } = require('ioredis-mock')
  return {
    __esModule: true,
    default: RedisMock,
  }
})

// ── Environment stubs — set BEFORE env.ts is imported ────────────────────────
process.env['NODE_ENV']               = 'test'
process.env['MONGO_URI']              = 'placeholder' // overridden in beforeAll
process.env['JWT_ACCESS_SECRET']      = 'test_access_secret_at_least_32_chars_long'
process.env['JWT_REFRESH_SECRET']     = 'test_refresh_secret_at_least_32_chars_long'
process.env['JWT_ACCESS_EXPIRES_IN']  = '15m'
process.env['JWT_REFRESH_EXPIRES_IN'] = '7d'
process.env['BCRYPT_ROUNDS']          = '4'   // low cost for fast tests
process.env['CLIENT_ORIGIN']          = 'http://localhost:5173'
process.env['FEED_CACHE_TTL']         = '60'

import app from '../app'

let mongod: MongoMemoryServer

// ── Setup / Teardown ──────────────────────────────────────────────────────────

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  await mongoose.connect(mongod.getUri())
})

afterEach(async () => {
  const collections = mongoose.connection.collections
  for (const key in collections) {
    await collections[key].deleteMany({})
  }
})

afterAll(async () => {
  await mongoose.disconnect()
  await mongod.stop()
})

// ── Helpers ───────────────────────────────────────────────────────────────────

const TEST_USER = {
  name:     'Test User',
  username: 'testuser',
  email:    'test@connectx.io',
  password: 'Password1',
}

/** Register a fresh user and return { accessToken, cookie } */
async function registerUser(): Promise<{ accessToken: string; cookie: string[] }> {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send(TEST_USER)

  return {
    accessToken: res.body?.data?.accessToken as string,
    cookie:      ((res.headers['set-cookie'] as unknown) ?? []) as string[],
  }
}

// ── Health ────────────────────────────────────────────────────────────────────

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.status).toBe('ok')
  })
})

// ── Auth: Register ────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/register', () => {
  it('registers a new user — returns 201 with accessToken and HttpOnly cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(TEST_USER)

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.statusCode).toBe(201)
    expect(res.body.data.accessToken).toBeDefined()
    expect(res.body.data.user.email).toBe(TEST_USER.email)
    expect(res.body.data.user.password).toBeUndefined()
    expect(res.headers['set-cookie']).toBeDefined()
  })

  it('rejects duplicate email — 409', async () => {
    await request(app).post('/api/v1/auth/register').send(TEST_USER)
    const res = await request(app).post('/api/v1/auth/register').send(TEST_USER)
    expect(res.status).toBe(409)
    expect(res.body.success).toBe(false)
  })

  it('rejects weak password — 422', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...TEST_USER, password: 'weak' })
    expect(res.status).toBe(422)
  })

  it('rejects invalid email — 422', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...TEST_USER, email: 'not-an-email' })
    expect(res.status).toBe(422)
  })
})

// ── Auth: Login ───────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/login', () => {
  it('logs in with correct credentials — 200 with accessToken', async () => {
    await request(app).post('/api/v1/auth/register').send(TEST_USER)

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_USER.email, password: TEST_USER.password })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.accessToken).toBeDefined()
  })

  it('rejects wrong password — 401', async () => {
    await request(app).post('/api/v1/auth/register').send(TEST_USER)

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_USER.email, password: 'WrongPass1' })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('rejects unknown email — 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@connectx.io', password: 'Password1' })
    expect(res.status).toBe(401)
  })
})

// ── Auth: Me ──────────────────────────────────────────────────────────────────

describe('GET /api/v1/auth/me', () => {
  it('returns current user profile with valid token', async () => {
    const { accessToken } = await registerUser()

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)

    expect(res.status).toBe(200)
    expect(res.body.data.user.email).toBe(TEST_USER.email)
  })

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/auth/me')
    expect(res.status).toBe(401)
  })
})

// ── Auth: Refresh ─────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/refresh', () => {
  it('returns new access token with valid refresh cookie', async () => {
    const { cookie } = await registerUser()

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(res.body.data.accessToken).toBeDefined()
    expect(res.headers['set-cookie']).toBeDefined()
  })

  it('returns 401 without refresh cookie', async () => {
    const res = await request(app).post('/api/v1/auth/refresh')
    expect(res.status).toBe(401)
  })
})

// ── Auth: Logout ──────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/logout', () => {
  it('clears refresh cookie on logout', async () => {
    const { accessToken, cookie } = await registerUser()

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)

    const setCookie = ((res.headers['set-cookie'] as unknown) ?? []) as string[]
    const cleared = setCookie.find((c) =>
      c.includes('refresh_token=;') || c.includes('Expires=Thu, 01 Jan 1970')
    )
    expect(cleared).toBeDefined()
  })
})

// ── Auth: Profile Update ──────────────────────────────────────────────────────

describe('PUT /api/v1/auth/me', () => {
  it('updates bio and location', async () => {
    const { accessToken } = await registerUser()

    const res = await request(app)
      .put('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ bio: 'Hello World', location: 'San Francisco' })

    expect(res.status).toBe(200)
    expect(res.body.data.user.bio).toBe('Hello World')
    expect(res.body.data.user.location).toBe('San Francisco')
  })
})

// ── Posts: Create ─────────────────────────────────────────────────────────────

describe('POST /api/v1/posts', () => {
  it('creates a post and extracts #hashtags into tags[]', async () => {
    const { accessToken } = await registerUser()

    const res = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ content: 'Hello #ConnectX world!' })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.post.content).toBe('Hello #ConnectX world!')
    expect(res.body.data.post.tags).toContain('#connectx')
  })

  it('rejects empty content — 422', async () => {
    const { accessToken } = await registerUser()

    const res = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ content: '' })

    expect(res.status).toBe(422)
  })

  it('requires auth — 401 without token', async () => {
    const res = await request(app)
      .post('/api/v1/posts')
      .send({ content: 'Hello!' })
    expect(res.status).toBe(401)
  })
})

// ── Posts: Feed ───────────────────────────────────────────────────────────────

describe('GET /api/v1/posts (feed)', () => {
  it('returns global feed with cursor pagination fields', async () => {
    const { accessToken } = await registerUser()

    // Create two posts
    await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ content: 'Post A' })
    await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ content: 'Post B' })

    const res = await request(app)
      .get('/api/v1/posts')
      .set('Authorization', `Bearer ${accessToken}`)

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data.posts)).toBe(true)
    expect(res.body.data.posts.length).toBeGreaterThanOrEqual(2)
    // nextCursor is string (ObjectId) or null
    expect(
      res.body.data.nextCursor === null ||
        typeof res.body.data.nextCursor === 'string'
    ).toBe(true)
  })
})

// ── 404 handler ───────────────────────────────────────────────────────────────

describe('Unknown routes', () => {
  it('returns 404 for a non-existent non-API route', async () => {
    // Use a top-level path that has no route — this won't trigger auth middleware
    const res = await request(app).get('/this-route-does-not-exist')
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
  })
})
