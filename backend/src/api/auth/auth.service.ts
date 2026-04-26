/**
 * src/api/auth/auth.service.ts
 * Authentication business logic.
 *
 * Responsibilities:
 *  - register / login / logout
 *  - JWT dual-token issuance + rotation
 *  - Refresh-token Redis blacklist
 *  - Profile read / update
 */

import bcrypt from 'bcryptjs'
import { UserModel, IUser } from './auth.model'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getTokenTTL,
} from '../../lib/jwt'
import { blacklistToken, isTokenBlacklisted } from '../../config/redis'
import { AppError } from '../../middleware/error.middleware'
import { env } from '../../config/env'
import type { RegisterInput, LoginInput, UpdateProfileInput } from './auth.validation'

// ── Token pair ────────────────────────────────────────────────────────────────

export interface TokenPair {
  accessToken: string
  refreshToken: string
  refreshJti: string
}

// ── Register ─────────────────────────────────────────────────────────────────

export async function registerUser(
  input: RegisterInput
): Promise<{ user: IUser; tokens: TokenPair }> {
  const existing = await UserModel.findOne({
    $or: [{ email: input.email }, { username: input.username }],
  }).lean()

  if (existing) {
    const field =
      (existing as { email: string; username: string }).email === input.email
        ? 'Email'
        : 'Username'
    throw new AppError(`${field} is already taken`, 409)
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS)

  const user = await UserModel.create({
    name: input.name,
    username: input.username,
    email: input.email,
    password: passwordHash,
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(
      input.name
    )}&background=6366f1&color=fff&size=80`,
  })

  const tokens = issueTokens(user._id.toString())
  return { user, tokens }
}

// ── Login ─────────────────────────────────────────────────────────────────────

export async function loginUser(
  input: LoginInput
): Promise<{ user: IUser; tokens: TokenPair }> {
  const user = await UserModel.findOne({ email: input.email }).select('+password')
  if (!user) throw new AppError('Invalid email or password', 401)

  const valid = await bcrypt.compare(input.password, user.password)
  if (!valid) throw new AppError('Invalid email or password', 401)

  // Mark online — fire-and-forget
  void UserModel.findByIdAndUpdate(user._id, { isOnline: true }).lean()

  const tokens = issueTokens(user._id.toString())
  return { user, tokens }
}

// ── Refresh token ─────────────────────────────────────────────────────────────

export async function refreshTokens(refreshToken: string): Promise<{
  accessToken: string
  newRefreshToken: string
  newJti: string
}> {
  let payload
  try {
    payload = verifyRefreshToken(refreshToken)
  } catch {
    throw new AppError('Invalid or expired refresh token', 401)
  }

  const blacklisted = await isTokenBlacklisted(payload.jti)
  if (blacklisted) throw new AppError('Refresh token has been revoked', 401)

  // Rotate: blacklist old token, issue fresh pair
  const ttl = getTokenTTL(refreshToken)
  if (ttl > 0) await blacklistToken(payload.jti, ttl)

  const accessToken = signAccessToken(payload.sub)
  const { token: newRefreshToken, jti: newJti } = signRefreshToken(payload.sub)

  return { accessToken, newRefreshToken, newJti }
}

// ── Logout ────────────────────────────────────────────────────────────────────

export async function logoutUser(
  userId: string,
  refreshToken?: string
): Promise<void> {
  // Mark offline — parallel with blacklisting
  const offlineUpdate = UserModel.findByIdAndUpdate(userId, {
    isOnline: false,
  }).lean()

  const blacklistOp = async () => {
    if (!refreshToken) return
    try {
      const payload = verifyRefreshToken(refreshToken)
      const ttl = getTokenTTL(refreshToken)
      if (ttl > 0) await blacklistToken(payload.jti, ttl)
    } catch {
      // Token already expired — nothing to blacklist
    }
  }

  await Promise.all([offlineUpdate, blacklistOp()])
}

// ── Profile ───────────────────────────────────────────────────────────────────

export async function getMe(userId: string): Promise<IUser> {
  const user = await UserModel.findById(userId)
  if (!user) throw new AppError('User not found', 404)
  return user
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<IUser> {
  const user = await UserModel.findByIdAndUpdate(userId, input, {
    new: true,
    runValidators: true,
  })
  if (!user) throw new AppError('User not found', 404)
  return user
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function issueTokens(userId: string): TokenPair {
  const accessToken = signAccessToken(userId)
  const { token: refreshToken, jti: refreshJti } = signRefreshToken(userId)
  return { accessToken, refreshToken, refreshJti }
}
