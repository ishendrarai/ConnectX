/**
 * src/api/posts/post.model.ts
 * Post Mongoose model — production-grade with:
 *  - tags[] field (indexed, used for trending queries)
 *  - isDeleted soft-delete flag
 *  - Compound indexes for cursor-based pagination
 */

import { Schema, model, Document, Types } from 'mongoose'

export interface IPost extends Document {
  _id: Types.ObjectId
  author: Types.ObjectId
  content: string
  images: string[]
  tags: string[]
  likes: number
  comments: number
  shares: number
  isDeleted: boolean
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const postSchema = new Schema<IPost>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 4,
        message: 'A post can have at most 4 images',
      },
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    likes:    { type: Number, default: 0, min: 0 },
    comments: { type: Number, default: 0, min: 0 },
    shares:   { type: Number, default: 0, min: 0 },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date },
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
        delete r['isDeleted']
        delete r['deletedAt']
        return r
      },
    },
  }
)

// ── Indexes ─────────────────────────────────────────────────────────────────
// Cursor-based pagination: newest first, scoped to non-deleted posts
postSchema.index({ isDeleted: 1, _id: -1 })
// Per-author timeline
postSchema.index({ author: 1, isDeleted: 1, _id: -1 })
// Trending/tag queries
postSchema.index({ tags: 1, createdAt: -1 })
// Legacy compat
postSchema.index({ createdAt: -1 })
postSchema.index({ likes: -1 })

export const PostModel = model<IPost>('Post', postSchema)
