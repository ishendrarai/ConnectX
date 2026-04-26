import { Schema, model, Document, Types } from 'mongoose'

export interface IConversation extends Document {
  _id: Types.ObjectId
  participants: Types.ObjectId[]
  lastMessage?: Types.ObjectId
  status: 'pending' | 'accepted' | 'rejected'
  initiatedBy: Types.ObjectId
  updatedAt: Date
  createdAt: Date
}

const conversationSchema = new Schema<IConversation>(
  {
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    initiatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

export const ConversationModel = model<IConversation>('Conversation', conversationSchema)
