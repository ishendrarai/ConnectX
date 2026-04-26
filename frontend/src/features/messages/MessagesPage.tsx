import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { messageApi, userApi } from '../../api'
import { onNewMessage } from '../../api/socket'
import { useAuthStore } from '../../store/authStore'
import type { Conversation, Message, User } from '../../types'
import { Avatar } from '../../components/ui/Avatar'
import { Send, MessageCircle, MessageSquarePlus } from 'lucide-react'
import clsx from 'clsx'
import { NewChatModal } from './NewChatModal'

export const MessagesPage: React.FC = () => {
  const { user: me } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConv, setActiveConv] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loadingConv, setLoadingConv] = useState(true)
  const [loadingMsg, setLoadingMsg] = useState(false)
  const [showNewChat, setShowNewChat] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const loadConvs = async () => {
      try {
        const res = await messageApi.getConversations()
        setConversations(res.data.data.conversations)
      } catch (err) {
        console.error('Failed to load conversations', err)
      } finally {
        setLoadingConv(false)
      }
    }
    loadConvs()
  }, [])

  // Handle incoming targetUser from router state
  useEffect(() => {
    if (!loadingConv && location.state?.targetUser) {
      handleSelectNewChatUser(location.state.targetUser as User)
      // Clear state so it doesn't trigger again on re-renders
      navigate('/messages', { replace: true, state: {} })
    }
  }, [loadingConv, location.state, navigate])

  useEffect(() => {
    if (!activeConv || !me) return
    const targetUserId = getOtherParticipant(activeConv, me.id)?.id
    if (!targetUserId) return

    const loadMessages = async () => {
      setLoadingMsg(true)
      try {
        const res = await messageApi.getMessages(targetUserId)
        setMessages(res.data.data.messages)
      } catch (err) {
        console.error('Failed to load messages', err)
      } finally {
        setLoadingMsg(false)
      }
    }
    loadMessages()
  }, [activeConv, me])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const unsub = onNewMessage((rawMsg) => {
      const newMsg = rawMsg as Message
      
      // Update conversations list (move to top, update last message)
      setConversations(prev => {
        const idx = prev.findIndex(c => c.id === newMsg.conversation)
        if (idx > -1) {
          const updated = [...prev]
          updated[idx] = { ...updated[idx], lastMessage: newMsg, updatedAt: newMsg.createdAt }
          // Move to top
          const [conv] = updated.splice(idx, 1)
          return [conv, ...updated]
        } else {
          // Brand new conversation from someone else or us! Fetch the list to get full participant details.
          messageApi.getConversations().then(res => setConversations(res.data.data.conversations))
          return prev
        }
      })

      // If this message belongs to the active conversation, append it
      // Also check if it belongs to a temporary conversation we just started
      const targetUserId = activeConv && me ? getOtherParticipant(activeConv, me.id)?.id : null
      const isForTempConv = activeConv?.id.startsWith('temp-') && me && (
        (typeof newMsg.sender === 'object' && newMsg.sender.id === me.id && newMsg.recipient === targetUserId) ||
        (typeof newMsg.sender === 'object' && newMsg.sender.id === targetUserId && newMsg.recipient === me.id)
      )

      if (activeConv && (newMsg.conversation === activeConv.id || isForTempConv)) {
        setMessages(prev => {
          if (prev.find(m => m.id === newMsg.id)) return prev
          return [...prev, newMsg]
        })
      }
    })
    return unsub
  }, [activeConv, me])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || !activeConv || !me) return
    const targetUserId = getOtherParticipant(activeConv, me.id)?.id
    if (!targetUserId) return

    try {
      const res = await messageApi.sendMessage(targetUserId, input)
      setInput('')
      
      // If we were in a temporary conversation, swap it out for the real one so future messages sync properly
      if (activeConv.id.startsWith('temp-')) {
        const convsRes = await messageApi.getConversations()
        setConversations(convsRes.data.data.conversations)
        const realConv = convsRes.data.data.conversations.find(c => c.id === res.data.data.message.conversation)
        if (realConv) {
          setActiveConv(realConv)
        }
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send message')
      console.error('Failed to send message', err)
    }
  }

  const handleAcceptRequest = async () => {
    if (!activeConv) return
    const convId = activeConv.id
    try {
      await messageApi.acceptConversation(convId)
      setConversations(prev => prev.map(c => c.id === convId ? { ...c, status: 'accepted' } : c))
      setActiveConv(prev => prev ? { ...prev, status: 'accepted' } : null)
    } catch (err: any) {
      console.error('Failed to accept request', err)
      alert(err.response?.data?.message || 'Failed to accept the message request. Please try again.')
    }
  }

  const handleRejectRequest = async () => {
    if (!activeConv) return
    const convId = activeConv.id
    try {
      await messageApi.rejectConversation(convId)
      setConversations(prev => prev.filter(c => c.id !== convId))
      setActiveConv(null)
    } catch (err: any) {
      console.error('Failed to reject request', err)
      alert(err.response?.data?.message || 'Failed to decline the message request. Please try again.')
    }
  }

  const handleBlockUser = async () => {
    if (!activeConv || !me) return
    const other = getOtherParticipant(activeConv, me.id)
    if (!other || other.id === me.id) return

    if (!confirm(`Are you sure you want to block ${other.name}? They won't be able to message you.`)) return

    try {
      await userApi.block(other.id)
      // The user requested that we do NOT delete or hide the chat after blocking
      alert(`${other.name} has been blocked.`)
    } catch (err: any) {
      console.error('Failed to block user', err)
      alert(err.response?.data?.message || 'Failed to block user. Please try again.')
    }
  }

  const handleDeleteChat = async () => {
    if (!activeConv) return
    
    if (!confirm('Are you sure you want to delete this conversation? This action cannot be undone.')) return
    
    try {
      if (!activeConv.id.startsWith('temp-')) {
        await messageApi.deleteConversation(activeConv.id)
      }
      setConversations(prev => prev.filter(c => c.id !== activeConv.id))
      setActiveConv(null)
    } catch (err: any) {
      console.error('Failed to delete chat', err)
      alert(err.response?.data?.message || 'Failed to delete conversation. Please try again.')
    }
  }

  const getOtherParticipant = (conv: Conversation, myId: string): User | undefined => {
    // Find the participant that is not the current user
    // Check both id and _id for Mongoose compatibility
    const other = conv.participants.find(p =>
      String((p as any).id ?? (p as any)._id) !== myId
    )
    // Never fall back to self — return undefined so callers can detect failure
    return other?.id === myId ? undefined : other
  }

  const handleSelectNewChatUser = (targetUser: User) => {
    setShowNewChat(false)
    if (!me) return

    // Check if conversation already exists
    const existingConv = conversations.find(c => {
      const other = getOtherParticipant(c, me.id)
      return other?.id === targetUser.id
    })

    if (existingConv) {
      setActiveConv(existingConv)
    } else {
      // Create a temporary conversation object
      const tempConv: Conversation = {
        id: `temp-${targetUser.id}`,
        participants: [me, targetUser],
        status: 'accepted',
        initiatedBy: me.id,
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
      setActiveConv(tempConv)
    }
  }

  return (
    <div className="max-w-[1000px] mx-auto py-6 px-4 h-[calc(100vh-80px)] flex gap-4">
      
      {/* ── Left Sidebar: Conversations ────────────────────────────────────── */}
      <div className="w-[320px] flex-shrink-0 card flex flex-col overflow-hidden h-full">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Messages</h2>
          <button 
            onClick={() => setShowNewChat(true)}
            className="p-2 rounded-full hover:bg-[var(--bg-secondary)] transition-colors"
            style={{ color: 'var(--brand)' }}
            title="New Chat"
          >
            <MessageSquarePlus size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {loadingConv ? (
            <div className="py-8 flex justify-center">
              <div className="w-5 h-5 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No messages yet.
            </div>
          ) : (
            conversations.map(conv => {
              const other = getOtherParticipant(conv, me?.id || '')
              if (!other) return null
              const isUnread = conv.lastMessage && conv.lastMessage.sender !== me?.id && !conv.lastMessage.read

              return (
                <div
                  key={conv.id}
                  onClick={() => setActiveConv(conv)}
                  className={clsx(
                    'flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b border-[var(--border)]',
                    activeConv?.id === conv.id ? 'bg-[var(--bg-secondary)]' : 'hover:bg-[var(--bg-secondary)]'
                  )}
                >
                  <Avatar src={other.avatar} name={other.name} size="md" isOnline={other.isOnline} />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{other.name}</p>
                      {conv.lastMessage && (
                        <span className="text-[10px] flex-shrink-0 ml-2" style={{ color: isUnread ? 'var(--brand)' : 'var(--text-muted)', fontWeight: isUnread ? 600 : 400 }}>
                          {new Date(conv.lastMessage.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                    {conv.lastMessage && (
                      <p className={clsx('text-xs truncate', isUnread ? 'font-semibold' : 'text-muted')} style={{ color: isUnread ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        {conv.lastMessage.sender === me?.id && 'You: '}
                        {conv.lastMessage.content}
                      </p>
                    )}
                  </div>
                  {isUnread && <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: 'var(--brand)' }} />}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* ── Right Pane: Active Chat ────────────────────────────────────────── */}
      <div className="flex-1 card flex flex-col overflow-hidden h-full">
        {!activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-full mb-4 flex items-center justify-center" style={{ background: 'var(--bg-secondary)' }}>
              <MessageCircle size={28} style={{ color: 'var(--text-muted)' }} />
            </div>
            <h3 className="font-display font-semibold text-lg mb-1" style={{ color: 'var(--text-primary)' }}>Your Messages</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Select a conversation from the sidebar to start chatting.</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <div 
                className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => {
                  const other = getOtherParticipant(activeConv, me?.id || '')
                  if (other?.username) navigate(`/profile/${other.username}`)
                }}
              >
                <Avatar 
                  src={getOtherParticipant(activeConv, me?.id || '')?.avatar} 
                  name={getOtherParticipant(activeConv, me?.id || '')?.name} 
                  size="md" 
                  isOnline={getOtherParticipant(activeConv, me?.id || '')?.isOnline}
                />
                <div>
                  <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                    {getOtherParticipant(activeConv, me?.id || '')?.name}
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    @{getOtherParticipant(activeConv, me?.id || '')?.username}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleDeleteChat}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  Delete
                </button>
                <button 
                  onClick={handleBlockUser}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                >
                  Block
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 custom-scrollbar">
              {loadingMsg ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  Say hello to {getOtherParticipant(activeConv, me?.id || '')?.name}!
                </div>
              ) : (
                messages.map(msg => {
                  const isMine = msg.sender === me?.id || (typeof msg.sender === 'object' && msg.sender.id === me?.id)
                  return (
                    <div key={msg.id} className={clsx('flex flex-col max-w-[75%]', isMine ? 'self-end items-end' : 'self-start items-start')}>
                      <div 
                        className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                        style={{ 
                          background: isMine ? 'var(--brand)' : 'var(--bg-secondary)',
                          color: isMine ? '#ffffff' : 'var(--text-primary)',
                          borderBottomRightRadius: isMine ? '4px' : '16px',
                          borderBottomLeftRadius: !isMine ? '4px' : '16px',
                        }}
                      >
                        {msg.content}
                      </div>
                      <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Request or Input Area */}
            {activeConv.status === 'pending' && String(activeConv.initiatedBy) !== me?.id ? (
              <div className="p-6 border-t border-[var(--border)] bg-[var(--bg-secondary)] text-center animate-slide-up">
                <p className="text-sm font-medium mb-4" style={{ color: 'var(--text-primary)' }}>
                  {getOtherParticipant(activeConv, me?.id || '')?.name} wants to message you.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button onClick={handleAcceptRequest} className="btn-primary px-6">Accept</button>
                  <button 
                    onClick={handleRejectRequest} 
                    className="px-6 py-2 rounded-xl text-sm font-medium border border-red-200 text-red-600 hover:bg-red-50 transition-colors bg-white"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSend} className="p-4 border-t border-[var(--border)] bg-[var(--bg-primary)]">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={activeConv.status === 'rejected' ? "Request declined" : "Type a message..."}
                    disabled={activeConv.status === 'rejected'}
                    className="flex-1 bg-[var(--bg-secondary)] rounded-full px-5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--brand)] transition-shadow"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || activeConv.status === 'rejected'}
                    className="p-3 rounded-full text-white transition-opacity disabled:opacity-50"
                    style={{ background: 'var(--brand)' }}
                  >
                    <Send size={16} />
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>

      <NewChatModal
        isOpen={showNewChat}
        onClose={() => setShowNewChat(false)}
        onSelectUser={handleSelectNewChatUser}
        myId={me?.id || ''}
      />
    </div>
  )
}
