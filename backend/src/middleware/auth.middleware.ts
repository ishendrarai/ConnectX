import { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '../lib/jwt'
import { isTokenBlacklisted } from '../config/redis'
import { UserModel } from '../api/auth/auth.model'
import { AppError } from './error.middleware'

export interface AuthRequest extends Request {
  userId: string
  username: string
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401)
  }

  const token = authHeader.slice(7)

  let payload
  try {
    payload = verifyAccessToken(token)
  } catch {
    throw new AppError('Invalid or expired access token', 401)
  }

  // Check Redis blacklist (gracefully skipped if Redis is unavailable)
  const blacklisted = await isTokenBlacklisted(payload.jti)
  if (blacklisted) {
    throw new AppError('Token has been revoked', 401)
  }

  // Verify user still exists
  const user = await UserModel.findById(payload.sub).lean()
  if (!user) {
    throw new AppError('User no longer exists', 401)
  }

  ;(req as AuthRequest).userId = payload.sub
  ;(req as AuthRequest).username = user.username
  next()
}
