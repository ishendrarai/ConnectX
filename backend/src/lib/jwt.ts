import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { env } from '../config/env'

export interface AccessTokenPayload {
  sub: string  // userId
  jti: string  // unique token id for blacklisting
  iat?: number
  exp?: number
}

export interface RefreshTokenPayload {
  sub: string
  jti: string
  iat?: number
  exp?: number
}

export function signAccessToken(userId: string): string {
  const payload: AccessTokenPayload = {
    sub: userId,
    jti: crypto.randomUUID(),
  }
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  })
}

export function signRefreshToken(userId: string): { token: string; jti: string } {
  const jti = crypto.randomUUID()
  const payload: RefreshTokenPayload = { sub: userId, jti }
  const token = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  })
  return { token, jti }
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload
}

/** Parse seconds-to-expiry from a JWT exp claim for Redis TTL */
export function getTokenTTL(token: string): number {
  const decoded = jwt.decode(token) as { exp?: number } | null
  if (!decoded?.exp) return 0
  return Math.max(0, decoded.exp - Math.floor(Date.now() / 1000))
}
