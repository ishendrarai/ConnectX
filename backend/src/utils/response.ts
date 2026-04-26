/**
 * src/utils/response.ts
 * Standardised API response helpers.
 *
 * Every response conforms to the spec format:
 * { success: boolean, statusCode: number, message: string, data?: object }
 */

import type { Response } from 'express'
import type { ApiResponse } from '../types'

export function sendSuccess<T>(
  res: Response,
  data?: T,
  statusCode = 200,
  message = 'Success'
): void {
  const body: ApiResponse<T> = {
    success: true,
    statusCode,
    message,
    ...(data !== undefined && { data }),
  }
  res.status(statusCode).json(body)
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 400,
  extra?: Record<string, unknown>
): void {
  const body: ApiResponse = {
    success: false,
    statusCode,
    message,
    ...extra,
  }
  res.status(statusCode).json(body)
}
