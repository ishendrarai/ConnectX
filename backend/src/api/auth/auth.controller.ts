/**
 * src/api/auth/auth.controller.ts
 * HTTP handlers for authentication endpoints.
 * All responses use the standard { success, statusCode, message, data } shape.
 */

import { Request, Response } from 'express'
import * as authService from './auth.service'
import type { AuthRequest } from '../../middleware/auth.middleware'
import { env } from '../../config/env'
import { sendSuccess } from '../../utils/response'

const REFRESH_COOKIE = 'refresh_token'

const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days ms
}

// ── Register ───────────────────────────────────────────────────────────────

export async function register(req: Request, res: Response): Promise<void> {
  const { user, tokens } = await authService.registerUser(req.body)

  res.cookie(REFRESH_COOKIE, tokens.refreshToken, COOKIE_OPTS)

  sendSuccess(
    res,
    { user, accessToken: tokens.accessToken },
    201,
    'Account created successfully'
  )
}

// ── Login ──────────────────────────────────────────────────────────────────

export async function login(req: Request, res: Response): Promise<void> {
  const { user, tokens } = await authService.loginUser(req.body)

  res.cookie(REFRESH_COOKIE, tokens.refreshToken, COOKIE_OPTS)

  sendSuccess(
    res,
    { user, accessToken: tokens.accessToken },
    200,
    'Logged in successfully'
  )
}

// ── Refresh ────────────────────────────────────────────────────────────────

export async function refresh(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies[REFRESH_COOKIE] as string | undefined
  if (!refreshToken) {
    res.status(401).json({
      success: false,
      statusCode: 401,
      message: 'No refresh token',
    })
    return
  }

  const { accessToken, newRefreshToken } = await authService.refreshTokens(
    refreshToken
  )

  res.cookie(REFRESH_COOKIE, newRefreshToken, COOKIE_OPTS)

  sendSuccess(res, { accessToken }, 200, 'Token refreshed')
}

// ── Logout ─────────────────────────────────────────────────────────────────

export async function logout(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies[REFRESH_COOKIE] as string | undefined
  await authService.logoutUser((req as AuthRequest).userId, refreshToken)

  res.clearCookie(REFRESH_COOKIE)
  sendSuccess(res, undefined, 200, 'Logged out successfully')
}

// ── Get Me ─────────────────────────────────────────────────────────────────

export async function getMe(req: Request, res: Response): Promise<void> {
  const user = await authService.getMe((req as AuthRequest).userId)
  sendSuccess(res, { user }, 200, 'Profile fetched')
}

// ── Update Me ──────────────────────────────────────────────────────────────

export async function updateMe(req: Request, res: Response): Promise<void> {
  const user = await authService.updateProfile(
    (req as AuthRequest).userId,
    req.body
  )
  sendSuccess(res, { user }, 200, 'Profile updated')
}
