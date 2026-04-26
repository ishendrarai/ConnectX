import { NotificationModel } from './notification.model'
import { AppError } from '../../middleware/error.middleware'

export async function getNotifications(userId: string, onlyUnread = false) {
  const filter: Record<string, unknown> = { recipient: userId }
  if (onlyUnread) filter.read = false

  const notifications = await NotificationModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('sender', 'name username avatar')
    .populate('post', 'content')
    .lean()

  const unreadCount = await NotificationModel.countDocuments({ recipient: userId, read: false })

  return { notifications, unreadCount }
}

export async function markAsRead(notificationId: string, userId: string): Promise<void> {
  const notif = await NotificationModel.findById(notificationId)
  if (!notif) throw new AppError('Notification not found', 404)
  if (notif.recipient.toString() !== userId) throw new AppError('Forbidden', 403)

  notif.read = true
  await notif.save()
}

export async function markAllAsRead(userId: string): Promise<void> {
  await NotificationModel.updateMany({ recipient: userId, read: false }, { read: true })
}

export async function deleteNotification(notifId: string, userId: string): Promise<void> {
  const notif = await NotificationModel.findById(notifId)
  if (!notif) throw new AppError('Notification not found', 404)
  if (notif.recipient.toString() !== userId) throw new AppError('Forbidden', 403)
  await notif.deleteOne()
}
