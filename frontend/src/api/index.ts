import api from './client'
import type { User, Post, Notification, TrendingTopic, SuggestedUser, Message, Conversation } from '../types'

// ── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { name: string; username: string; email: string; password: string }) =>
    api.post<{ data: { user: User; accessToken: string } }>('/auth/register', data),

  login: (email: string, password: string) =>
    api.post<{ data: { user: User; accessToken: string } }>('/auth/login', { email, password }),

  logout: () => api.post('/auth/logout'),

  refresh: () =>
    api.post<{ data: { accessToken: string } }>('/auth/refresh'),

  me: () =>
    api.get<{ data: { user: User } }>('/auth/me'),

  updateMe: (data: Partial<Pick<User, 'name' | 'username' | 'bio' | 'location' | 'website' | 'avatar' | 'coverImage' | 'title' | 'birthdate'>>) =>
    api.put<{ data: { user: User } }>('/auth/me', data),
}

// ── Posts / Feed ────────────────────────────────────────────────────────────
export const postApi = {
  getFeed: (params?: { cursor?: string; limit?: number; type?: 'for-you' | 'following' }) =>
    api.get<{ data: { posts: Post[]; nextCursor: string | null } }>('/posts', { params }),

  create: (content: string, images: string[] = []) =>
    api.post<{ data: { post: Post } }>('/posts', { content, images }),

  delete: (id: string) => api.delete(`/posts/${id}`),

  like: (id: string) =>
    api.post<{ data: { likes: number } }>(`/posts/${id}/like`),

  unlike: (id: string) =>
    api.delete<{ data: { likes: number } }>(`/posts/${id}/like`),

  bookmark: (id: string) => api.post(`/posts/${id}/bookmark`),

  removeBookmark: (id: string) => api.delete(`/posts/${id}/bookmark`),

  getBookmarks: () =>
    api.get<{ data: { posts: Post[] } }>('/posts/bookmarks'),

  getUserPosts: (userId: string, cursor?: string) =>
    api.get<{ data: { posts: Post[]; nextCursor: string | null } }>(`/posts/user/${userId}`, {
      params: cursor ? { cursor } : {},
    }),

  share: (id: string) => api.post<{ data: { shares: number } }>(`/posts/${id}/share`),
}

// ── Comments ────────────────────────────────────────────────────────────────
export const commentApi = {
  getComments: (postId: string) => api.get<{ data: { comments: any[] } }>(`/comments/post/${postId}`),
  getUserComments: (userId: string) => api.get<{ data: { comments: any[] } }>(`/comments/user/${userId}`),
  addComment: (postId: string, content: string) => api.post<{ data: { comment: any } }>(`/comments/post/${postId}`, { content }),
  deleteComment: (commentId: string) => api.delete(`/comments/${commentId}`),
}

// ── Users ───────────────────────────────────────────────────────────────────
export const userApi = {
  getUser: (idOrUsername: string) =>
    api.get<{ data: { user: User & { isFollowing: boolean } } }>(`/users/${idOrUsername}`),

  follow: (id: string) => api.post(`/users/${id}/follow`),
  unfollow: (id: string) => api.delete(`/users/${id}/follow`),
  block: (id: string) => api.post(`/users/${id}/block`),
  unblock: (id: string) => api.delete(`/users/${id}/block`),

  getFollowers: (id: string) => api.get<{ data: { users: User[] } }>(`/users/${id}/followers`),

  getFollowing: (id: string) => api.get<{ data: { users: User[] } }>(`/users/${id}/following`),

  getSuggestions: () =>
    api.get<{ data: { users: SuggestedUser[] } }>('/users/suggestions'),
}

// ── Notifications ────────────────────────────────────────────────────────────
export const notificationApi = {
  getAll: (onlyUnread = false) =>
    api.get<{ data: { notifications: Notification[]; unreadCount: number } }>('/notifications', {
      params: onlyUnread ? { unread: 'true' } : {},
    }),

  markRead: (id: string) => api.put(`/notifications/${id}/read`),

  markAllRead: () => api.put('/notifications/read-all'),

  delete: (id: string) => api.delete(`/notifications/${id}`),
}

// ── Discover ─────────────────────────────────────────────────────────────────
export const discoverApi = {
  trending: () =>
    api.get<{ data: { trending: TrendingTopic[] } }>('/trending'),

  search: (q: string) =>
    api.get<{ data: { posts: Post[]; users: User[] } }>('/search', { params: { q } }),
}

// ── Messages ─────────────────────────────────────────────────────────────────
export const messageApi = {
  getConversations: () =>
    api.get<{ data: { conversations: Conversation[] } }>('/messages/conversations'),

  getMessages: (userId: string) =>
    api.get<{ data: { messages: Message[] } }>(`/messages/${userId}`),

  sendMessage: (userId: string, content: string) =>
    api.post<{ data: { message: Message } }>(`/messages/${userId}`, { content }),

  acceptConversation: (convId: string) =>
    api.post<{ data: { conversation: Conversation } }>(`/messages/conversations/${convId}/accept`),

  rejectConversation: (convId: string) =>
    api.post<{ data: { conversation: Conversation } }>(`/messages/conversations/${convId}/reject`),

  deleteConversation: (id: string) => api.delete(`/messages/conversations/${id}`),
}

// ── Support ───────────────────────────────────────────────────────────────────
export const supportApi = {
  createTicket: (data: { name: string; email: string; subject?: string; message: string }) =>
    api.post('/support/contact', data),
}
