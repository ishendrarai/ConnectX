import { Request, Response } from 'express'
import { SupportTicketModel } from './support.model'
import { sendSuccess } from '../../utils/response'
import { AppError } from '../../middleware/error.middleware'

export async function createTicket(req: Request, res: Response): Promise<void> {
  const { name, email, subject, message } = req.body

  if (!name || !email || !message) {
    throw new AppError('Name, email, and message are required', 400)
  }

  // Create the support ticket in the database
  await SupportTicketModel.create({
    name,
    email,
    subject,
    message,
  })

  // We simply save to DB for now. An email system could be integrated here later.

  sendSuccess(res, null, 201, 'Message sent successfully')
}
