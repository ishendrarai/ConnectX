import { Schema, model, Document, Types } from 'mongoose'

export interface IBookmark extends Document {
  _id: Types.ObjectId
  user: Types.ObjectId
  post: Types.ObjectId
  createdAt: Date
}

const bookmarkSchema = new Schema<IBookmark>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
  },
  { timestamps: true }
)

bookmarkSchema.index({ user: 1, post: 1 }, { unique: true })

export const BookmarkModel = model<IBookmark>('Bookmark', bookmarkSchema)
