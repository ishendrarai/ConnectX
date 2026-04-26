import { z } from 'zod'

export const createPostSchema = z.object({
  content: z.string().trim().min(1, 'Post cannot be empty').max(500, 'Post too long'),
  images: z
    .array(z.string().url('Invalid image URL'))
    .max(4, 'Maximum 4 images per post')
    .default([]),
})

export const feedQuerySchema = z.object({
  cursor: z.string().optional(),
  limit:  z.string().default('20').transform(Number),
  type:   z.enum(['following', 'for-you']).default('for-you'),
})

export type CreatePostInput = z.infer<typeof createPostSchema>
export type FeedQuery       = z.infer<typeof feedQuerySchema>
