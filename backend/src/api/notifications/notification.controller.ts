/**
 * src/api/notifications/notification.controller.ts
 * HTTP handlers for notification endpoints.
 */

import { Request, Response } from 'express'
import * as notifService from './notification.service'
import type { AuthRequest } from '../../middleware/auth.middleware'
import { sendSuccess } from '../../utils/response'

export async function getNotifications(
  req: Request,
  res: Response
): Promise<void> {
  const onlyUnread = req.query.unread === 'true'
  const result = await notifService.getNotifications(
    (req as AuthRequest).userId,
    onlyUnread
  )
  sendSuccess(res, result, 200, 'Notifications fetched')
}

export async function markAsRead(req: Request, res: Response): Promise<void> {
  await notifService.markAsRead(req.params.id, (req as AuthRequest).userId)
  sendSuccess(res, undefined, 200, 'Notification marked as read')
}

export async function markAllAsRead(
  req: Request,
  res: Response
): Promise<void> {
  await notifService.markAllAsRead((req as AuthRequest).userId)
  sendSuccess(res, undefined, 200, 'All notifications marked as read')
}

export async function deleteNotification(
  req: Request,
  res: Response
): Promise<void> {
  await notifService.deleteNotification(
    req.params.id,
    (req as AuthRequest).userId
  )
  sendSuccess(res, undefined, 200, 'Notification deleted')
}
