import { Schema, model, Document, Types } from 'mongoose'

export interface IFollow extends Document {
  _id: Types.ObjectId
  follower: Types.ObjectId
  following: Types.ObjectId
  createdAt: Date
}

const followSchema = new Schema<IFollow>(
  {
    follower: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    following: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
)

followSchema.index({ follower: 1, following: 1 }, { unique: true })
followSchema.index({ following: 1 })

export const FollowModel = model<IFollow>('Follow', followSchema)
