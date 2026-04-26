import React, { useState } from 'react'
import { Send, CheckCircle, Mail, MessageSquare, Twitter, Github } from 'lucide-react'
import { supportApi } from '../../api'

const ContactMethod: React.FC<{
  icon: React.ReactNode
  label: string
  value: string
  sub: string
}> = ({ icon, label, value, sub }) => (
  <div
    className="flex items-start gap-3 p-4 rounded-xl"
    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
  >
    <div
      className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
      style={{ background: 'var(--brand-light)', color: 'var(--brand)' }}
    >
      {icon}
    </div>
    <div>
      <p className="font-semibold text-xs uppercase tracking-wide mb-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{value}</p>
      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{sub}</p>
    </div>
  </div>
)

export const ContactContent: React.FC = () => {
  const [name, setName]       = useState('')
  const [email, setEmail]     = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent]       = useState(false)
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !email || !message) return
    setSending(true)
    try {
      await supportApi.createTicket({ name, email, subject, message })
      setSent(true)
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send message. Please try again later.')
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--brand-light)' }}
        >
          <CheckCircle size={32} style={{ color: 'var(--brand)' }} />
        </div>
        <h3 className="font-display font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
          Message Sent!
        </h3>
        <p style={{ color: 'var(--text-secondary)' }}>
          Thanks for reaching out, <strong>{name}</strong>. We'll get back to you at{' '}
          <strong>{email}</strong> within 24 hours.
        </p>
        <button
          onClick={() => { setSent(false); setName(''); setEmail(''); setSubject(''); setMessage('') }}
          className="text-sm font-medium hover:underline mt-2"
          style={{ color: 'var(--brand)' }}
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <>
      <p style={{ color: 'var(--text-secondary)' }}>
        Have a question, feedback, or need help? Our team is here for you. Choose a contact
        method below or fill out the form and we'll respond within 24 hours.
      </p>

      {/* Contact methods */}
      <div className="grid grid-cols-2 gap-3 my-1">
        <ContactMethod
          icon={<Mail size={16} />}
          label="Email"
          value="support@connectx.io"
          sub="Response within 24 h"
        />
        <ContactMethod
          icon={<MessageSquare size={16} />}
          label="Live Chat"
          value="In-app chat"
          sub="Mon–Fri, 9 AM–6 PM UTC"
        />
        <ContactMethod
          icon={<Twitter size={16} />}
          label="Twitter / X"
          value="@ConnectXApp"
          sub="For quick questions"
        />
        <ContactMethod
          icon={<Github size={16} />}
          label="GitHub Issues"
          value="github.com/connectx"
          sub="Bug reports & features"
        />
      </div>

      {/* Contact form */}
      <div className="rounded-xl p-5" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
        <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Send a Message</h3>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Name *</label>
              <input
                type="text"
                className="input-field text-sm py-2.5"
                placeholder="Your name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Email *</label>
              <input
                type="email"
                className="input-field text-sm py-2.5"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Subject</label>
            <input
              type="text"
              className="input-field text-sm py-2.5"
              placeholder="What's this about?"
              value={subject}
              onChange={e => setSubject(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Message *</label>
            <textarea
              className="input-field text-sm py-2.5 resize-none"
              rows={4}
              placeholder="Describe your question or issue in detail..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={sending || !name || !email || !message}
            className="btn-primary w-full justify-center mt-1"
          >
            {sending ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Sending...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Send size={15} /> Send Message
              </span>
            )}
          </button>
        </form>
      </div>
    </>
  )
}
