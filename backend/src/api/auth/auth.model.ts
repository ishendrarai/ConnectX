/**
 * src/api/auth/auth.model.ts — User Mongoose model
 *
 * Denormalized counters (followersCount, followingCount, postCount)
 * are maintained by the service layer — no embedded arrays.
 */

import { Schema, model, Document, Types } from 'mongoose'

export interface IUser extends Document {
  _id: Types.ObjectId
  name: string
  username: string
  email: string
  password: string
  avatar: string
  coverImage: string
  bio?: string
  location?: string
  website?: string
  title?: string
  birthdate?: string
  /** Denormalized counter — maintained by follow service */
  followingCount: number
  /** Denormalized counter — maintained by follow service */
  followersCount: number
  /** Denormalized counter — maintained by post service */
  postCount: number
  isOnline: boolean
  blockedUsers: Types.ObjectId[]
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-zA-Z0-9_]{3,30}$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false, // never returned by default
    },
    avatar: {
      type: String,
      default: '',
    },
    coverImage: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      maxlength: 300,
      default: '',
    },
    location: {
      type: String,
      maxlength: 100,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 60,
    },
    birthdate: {
      type: String,
      trim: true,
    },
    followingCount: { type: Number, default: 0, min: 0 },
    followersCount: { type: Number, default: 0, min: 0 },
    postCount:      { type: Number, default: 0, min: 0 },
    isOnline: { type: Boolean, default: false },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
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
        delete r['password']
        return r
      },
    },
  }
)

// unique:true on field definitions already creates indexes.
// Additional compound index for discovery / suggestions.
userSchema.index({ followersCount: -1 })
userSchema.index({ createdAt: -1 })

export const UserModel = model<IUser>('User', userSchema)
