import { Schema, model, Document, Types } from 'mongoose'

export interface IMessage extends Document {
  _id: Types.ObjectId
  conversation: Types.ObjectId
  sender: Types.ObjectId
  recipient: Types.ObjectId
  content: string
  read: boolean
  createdAt: Date
  updatedAt: Date
}

const messageSchema = new Schema<IMessage>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        const r = ret as Record<string, unknown>
        r['id'] = (r['_id'] as { toString(): string }).toString()
        delete r['_id']
        delete r['__v']
        return r
      },
    },
  }
)

export const MessageModel = model<IMessage>('Message', messageSchema)
