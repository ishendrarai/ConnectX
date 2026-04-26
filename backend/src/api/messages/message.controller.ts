import { Request, Response } from 'express'
import { ConversationModel } from './conversation.model'
import { MessageModel } from './message.model'
import { UserModel } from '../auth/auth.model'
import { sendSuccess } from '../../utils/response'
import { AppError } from '../../middleware/error.middleware'
import { AuthRequest } from '../../middleware/auth.middleware'
import { emitNewMessage } from '../../lib/socket'

export async function getConversations(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).userId

  const conversationsDocs = await ConversationModel.find({ participants: userId })
    .populate('participants', 'name username avatar isOnline')
    .populate('lastMessage')
    .sort({ updatedAt: -1 })

  const conversations = conversationsDocs.map(c => c.toJSON())

  sendSuccess(res, { conversations }, 200, 'Conversations fetched')
}

export async function getMessages(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).userId
  const targetUserId = req.params.userId

  // Find the conversation between these two users
  const conversation = await ConversationModel.findOne({
    participants: { $all: [userId, targetUserId] }
  })

  if (!conversation) {
    sendSuccess(res, { messages: [] }, 200, 'No conversation yet')
    return
  }

  // Mark all unread messages from the other person as read
  await MessageModel.updateMany(
    { conversation: conversation._id, recipient: userId, read: false },
    { $set: { read: true } }
  )

  const messagesDocs = await MessageModel.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })

  const messages = messagesDocs.map(m => m.toJSON())

  sendSuccess(res, { messages }, 200, 'Messages fetched')
}

export async function sendMessage(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).userId
  const targetUserId = req.params.userId
  const { content } = req.body

  if (!content || !content.trim()) {
    throw new AppError('Message content is required', 400)
  }

  // Check if either user is blocked
  const [sender, recipient] = await Promise.all([
    UserModel.findById(userId).select('blockedUsers').lean(),
    UserModel.findById(targetUserId).select('blockedUsers').lean()
  ])

  if (!recipient) throw new AppError('Recipient not found', 404)

  if ((sender as any).blockedUsers?.map((id: any) => id.toString()).includes(targetUserId)) {
    throw new AppError('You have blocked this user', 403)
  }

  if ((recipient as any).blockedUsers?.map((id: any) => id.toString()).includes(userId)) {
    throw new AppError('You have been blocked by this user', 403)
  }

  // Find or create conversation
  let conversation = await ConversationModel.findOne({
    participants: { $all: [userId, targetUserId] }
  })

  if (!conversation) {
    conversation = await ConversationModel.create({
      participants: [userId, targetUserId],
      status: 'pending',
      initiatedBy: userId
    })
  } else {
    // If conversation is rejected by the other person, do not allow sending
    if (conversation.status === 'rejected' && conversation.initiatedBy.toString() === userId) {
      throw new AppError('Your message request was declined', 403)
    }
    
    // If the recipient is replying to a pending conversation, auto-accept it!
    if (conversation.status === 'pending' && conversation.initiatedBy.toString() !== userId) {
      conversation.status = 'accepted'
    }
  }

  // Create message
  const message = await MessageModel.create({
    conversation: conversation._id,
    sender: userId,
    recipient: targetUserId,
    content: content.trim(),
  })

  // Update conversation lastMessage
  conversation.lastMessage = message._id
  conversation.updatedAt = message.createdAt
  await conversation.save()

  const populatedMessage = await message.populate('sender', 'name username avatar')

  // Emit socket event to the recipient
  emitNewMessage(targetUserId, populatedMessage.toJSON())
  // Emit back to sender as well so multiple devices sync
  emitNewMessage(userId, populatedMessage.toJSON())

  sendSuccess(res, { message: populatedMessage }, 201, 'Message sent')
}

export async function acceptConversation(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).userId
  const convId = req.params.id

  const conversation = await ConversationModel.findById(convId)
  if (!conversation) throw new AppError('Conversation not found', 404)

  if (!conversation.participants.map(p => p.toString()).includes(userId)) {
    throw new AppError('Not authorized', 403)
  }

  conversation.status = 'accepted'
  await conversation.save()

  // Re-fetch with populated participants so the frontend gets a complete object
  const populated = await ConversationModel.findById(convId)
    .populate('participants', 'name username avatar isOnline')
    .populate('lastMessage')

  sendSuccess(res, { conversation: populated!.toJSON() }, 200, 'Conversation accepted')
}

export async function rejectConversation(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).userId
  const convId = req.params.id

  const conversation = await ConversationModel.findById(convId)
  if (!conversation) throw new AppError('Conversation not found', 404)

  if (!conversation.participants.map(p => p.toString()).includes(userId)) {
    throw new AppError('Not authorized', 403)
  }

  conversation.status = 'rejected'
  await conversation.save()

  // Re-fetch with populated participants so the frontend gets a complete object
  const populated = await ConversationModel.findById(convId)
    .populate('participants', 'name username avatar isOnline')
    .populate('lastMessage')

  sendSuccess(res, { conversation: populated!.toJSON() }, 200, 'Conversation rejected')
}

export async function deleteConversation(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).userId
  const convId = req.params.id

  const conversation = await ConversationModel.findById(convId)
  if (!conversation) throw new AppError('Conversation not found', 404)

  if (!conversation.participants.map(p => p.toString()).includes(userId)) {
    throw new AppError('Not authorized', 403)
  }

  // Delete all messages in the conversation
  await MessageModel.deleteMany({ conversation: convId })
  
  // Delete the conversation itself
  await conversation.deleteOne()

  sendSuccess(res, null, 200, 'Conversation deleted successfully')
}
