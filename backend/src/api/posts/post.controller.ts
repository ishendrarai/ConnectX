/**
 * src/api/posts/post.controller.ts
 * HTTP handlers for post endpoints.
 */

import { Request, Response } from 'express'
import * as postService from './post.service'
import type { AuthRequest } from '../../middleware/auth.middleware'
import type { FeedQuery } from './post.validation'
import { sendSuccess } from '../../utils/response'

export async function getFeed(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as FeedQuery
  const result = await postService.getFeed((req as AuthRequest).userId, query)
  sendSuccess(res, result, 200, 'Feed fetched')
}

export async function createPost(req: Request, res: Response): Promise<void> {
  const post = await postService.createPost((req as AuthRequest).userId, req.body)
  sendSuccess(res, { post }, 201, 'Post created')
}

export async function deletePost(req: Request, res: Response): Promise<void> {
  await postService.deletePost(req.params.id, (req as AuthRequest).userId)
  sendSuccess(res, undefined, 200, 'Post deleted')
}

export async function likePost(req: Request, res: Response): Promise<void> {
  const result = await postService.likePost(req.params.id, (req as AuthRequest).userId)
  sendSuccess(res, result, 200, 'Post liked')
}

export async function unlikePost(req: Request, res: Response): Promise<void> {
  const result = await postService.unlikePost(req.params.id, (req as AuthRequest).userId)
  sendSuccess(res, result, 200, 'Like removed')
}

export async function bookmarkPost(req: Request, res: Response): Promise<void> {
  await postService.bookmarkPost(req.params.id, (req as AuthRequest).userId)
  sendSuccess(res, undefined, 200, 'Post bookmarked')
}

export async function removeBookmark(req: Request, res: Response): Promise<void> {
  await postService.removeBookmark(req.params.id, (req as AuthRequest).userId)
  sendSuccess(res, undefined, 200, 'Bookmark removed')
}

export async function getBookmarks(req: Request, res: Response): Promise<void> {
  const posts = await postService.getBookmarks((req as AuthRequest).userId)
  sendSuccess(res, { posts }, 200, 'Bookmarks fetched')
}

export async function getUserPosts(req: Request, res: Response): Promise<void> {
  const result = await postService.getUserPosts(
    req.params.userId,
    (req as AuthRequest).userId,
    req.query.cursor as string | undefined
  )
  sendSuccess(res, result, 200, 'User posts fetched')
}

export async function sharePost(req: Request, res: Response): Promise<void> {
  // Use the post service to increment the share counter
  const newSharesCount = await postService.sharePost(req.params.id)
  sendSuccess(res, { shares: newSharesCount }, 200, 'Post shared')
}
