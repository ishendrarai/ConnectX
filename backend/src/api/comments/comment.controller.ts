import { Request, Response } from 'express'
import { CommentModel } from './comment.model'
import { PostModel } from '../posts/post.model'
import { sendSuccess } from '../../utils/response'
import { AppError } from '../../middleware/error.middleware'
import { AuthRequest } from '../../middleware/auth.middleware'
import { NotificationModel } from '../notifications/notification.model'
import { emitNotification } from '../../lib/socket'

export async function getComments(req: Request, res: Response): Promise<void> {
  const { id } = req.params // post id
  const comments = await CommentModel.find({ post: id })
    .populate('author', 'name username avatar')
    .sort({ createdAt: 1 })
    .lean()

  sendSuccess(res, { comments }, 200, 'Comments fetched')
}

export async function getUserComments(req: Request, res: Response): Promise<void> {
  const { id } = req.params // user id
  const comments = await CommentModel.find({ author: id })
    .populate('author', 'name username avatar')
    .populate({
      path: 'post',
      select: 'author content createdAt',
      populate: { path: 'author', select: 'name username avatar' }
    })
    .sort({ createdAt: -1 })
    .lean()

  sendSuccess(res, { comments }, 200, 'User comments fetched')
}

export async function createComment(req: Request, res: Response): Promise<void> {
  const { id } = req.params // post id
  const { content } = req.body
  const userId = (req as AuthRequest).userId

  if (!content || !content.trim()) {
    throw new AppError('Comment content is required', 400)
  }

  const post = await PostModel.findById(id).select('author')
  if (!post) {
    throw new AppError('Post not found', 404)
  }

  const comment = await CommentModel.create({
    post: id,
    author: userId,
    content: content.trim(),
  })

  // Increment post comment count
  await PostModel.findByIdAndUpdate(id, { $inc: { comments: 1 } })

  const populatedComment = await comment.populate('author', 'name username avatar')

  // Notification for the post author (if it's not the commenter themselves)
  if (post.author.toString() !== userId) {
    const notification = await NotificationModel.create({
      recipient: post.author,
      sender: userId,
      type: 'comment',
      post: id,
      content: 'commented on your post',
    })
    const popNotif = await notification.populate('sender', 'name username avatar')
    emitNotification(post.author.toString(), popNotif.toJSON())
  }

  sendSuccess(res, { comment: populatedComment }, 201, 'Comment created')
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const { id } = req.params // comment id
  const userId = (req as AuthRequest).userId

  const comment = await CommentModel.findById(id)
  if (!comment) {
    throw new AppError('Comment not found', 404)
  }

  // Only the comment author or the post author can delete it.
  // Actually, for simplicity, let's just let the comment author delete it.
  if (comment.author.toString() !== userId) {
    throw new AppError('Not authorized', 403)
  }

  await CommentModel.findByIdAndDelete(id)
  
  // Decrement post comment count
  await PostModel.findByIdAndUpdate(comment.post, { $inc: { comments: -1 } })

  sendSuccess(res, null, 200, 'Comment deleted')
}
