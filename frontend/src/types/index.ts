export interface User {
  id: string
  name: string
  username: string
  avatar: string
  bio?: string
  location?: string
  website?: string
  coverImage?: string
  title?: string
  birthdate?: string
  joinedDate?: string
  following: number
  followers: number
  posts: number
  isOnline?: boolean
  isBlocked?: boolean
}

export interface Post {
  id: string
  author: User
  content: string
  images?: string[]
  createdAt: string
  timeAgo: string
  likes: number
  comments: number
  shares: number
  isLiked?: boolean
  isBookmarked?: boolean
}

export interface TrendingTopic {
  category: string
  topic: string
  postCount: string
}

export interface SuggestedUser {
  id: string
  name: string
  username: string
  avatar: string
}

export interface Notification {
  id: string
  type: 'like' | 'comment' | 'follow' | 'share' | 'mention'
  user: User
  content: string
  timeAgo: string
  read: boolean
  post?: Post
}

export interface Message {
  id: string
  conversation: string
  sender: User | string
  recipient: User | string
  content: string
  read: boolean
  createdAt: string
  updatedAt: string
}

export interface Conversation {
  id: string
  participants: User[]
  lastMessage?: Message
  status: 'pending' | 'accepted' | 'rejected'
  initiatedBy: string
  updatedAt: string
  createdAt: string
}
