import { Schema, model, Document } from 'mongoose'

export interface ISupportTicket extends Document {
  name: string
  email: string
  subject?: string
  message: string
  status: 'open' | 'resolved'
  createdAt: Date
  updatedAt: Date
}

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String },
    message: { type: String, required: true },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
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

export const SupportTicketModel = model<ISupportTicket>('SupportTicket', supportTicketSchema)
