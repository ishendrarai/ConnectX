import { io, Socket } from 'socket.io-client'
import { tokenStore } from './client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:5000'

let feedSocket: Socket | null = null
let notifSocket: Socket | null = null
let chatSocket: Socket | null = null

function getAuthToken() {
  return tokenStore.get() ?? ''
}

export function connectSockets(): void {
  const token = getAuthToken()
  if (!token) return

  feedSocket = io(`${SOCKET_URL}/feed`, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
  })

  notifSocket = io(`${SOCKET_URL}/notifications`, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
  })

  chatSocket = io(`${SOCKET_URL}/chat`, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
  })

  feedSocket.on('connect_error', (err) => {
    console.warn('[feed socket] connect error:', err.message)
  })
  notifSocket.on('connect_error', (err) => {
    console.warn('[notif socket] connect error:', err.message)
  })
  chatSocket.on('connect_error', (err) => {
    console.warn('[chat socket] connect error:', err.message)
  })
}

export function disconnectSockets(): void {
  feedSocket?.disconnect()
  notifSocket?.disconnect()
  chatSocket?.disconnect()
  feedSocket = null
  notifSocket = null
  chatSocket = null
}

export function onNewPost(cb: (post: unknown) => void): () => void {
  feedSocket?.on('new_post', cb)
  return () => feedSocket?.off('new_post', cb)
}

export function onNotification(cb: (notif: unknown) => void): () => void {
  notifSocket?.on('notification', cb)
  return () => notifSocket?.off('notification', cb)
}

export function onNewMessage(cb: (msg: unknown) => void): () => void {
  chatSocket?.on('new_message', cb)
  return () => chatSocket?.off('new_message', cb)
}
