import { Schema, model, Document, Types } from 'mongoose'

export type NotificationType = 'like' | 'comment' | 'follow' | 'share' | 'mention'

export interface INotification extends Document {
  _id: Types.ObjectId
  recipient: Types.ObjectId
  sender: Types.ObjectId
  type: NotificationType
  post?: Types.ObjectId
  content: string
  read: boolean
  createdAt: Date
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sender:    { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'share', 'mention'],
      required: true,
    },
    post: { type: Schema.Types.ObjectId, ref: 'Post' },
    content: { type: String, required: true, maxlength: 300 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
)

notificationSchema.index({ recipient: 1, createdAt: -1 })
notificationSchema.index({ recipient: 1, read: 1 })

export const NotificationModel = model<INotification>('Notification', notificationSchema)
