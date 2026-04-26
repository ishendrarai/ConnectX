import React from 'react'
import { LifeBuoy, BookOpen, MessageCircle, Zap, Shield, Users } from 'lucide-react'

const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <div>
    <div className="flex items-center gap-2.5 mb-2">
      <span style={{ color: 'var(--brand)' }}>{icon}</span>
      <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>{title}</h3>
    </div>
    <div style={{ color: 'var(--text-secondary)' }}>{children}</div>
  </div>
)

const Faq: React.FC<{ q: string; a: string }> = ({ q, a }) => (
  <div className="rounded-xl p-4" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
    <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Q: {q}</p>
    <p style={{ color: 'var(--text-secondary)' }}>{a}</p>
  </div>
)

export const HelpCenterContent: React.FC = () => (
  <>
    <div className="rounded-xl p-5 mb-2" style={{ background: 'var(--brand-light)', border: '1px solid var(--brand)', borderOpacity: 0.2 }}>
      <p className="font-semibold" style={{ color: 'var(--brand)' }}>
        👋 Welcome to ConnectX Help Center
      </p>
      <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
        Find answers, troubleshoot issues, and learn how to get the most out of ConnectX.
      </p>
    </div>

    <Section icon={<Zap size={16} />} title="Getting Started">
      <p>
        ConnectX is a real-time social platform built for meaningful connections. After creating
        your account, complete your profile by adding an avatar, bio, and location — this helps
        others discover you.
      </p>
    </Section>

    <Section icon={<Users size={16} />} title="Following &amp; Connections">
      <p>
        Navigate to any user's profile and click <strong>Follow</strong> to see their posts in
        your personalised feed. Your <em>Following</em> feed only shows posts from people you
        follow, while <em>For You</em> shows trending content from everyone.
      </p>
    </Section>

    <Section icon={<BookOpen size={16} />} title="Posting &amp; Engagement">
      <ul className="list-disc list-inside space-y-1">
        <li>Posts can be up to 500 characters.</li>
        <li>Add up to 4 image URLs per post.</li>
        <li>Use <code className="px-1 rounded text-xs" style={{ background: 'var(--bg-tertiary)', color: 'var(--brand)' }}>#hashtags</code> to categorise your content — they appear in Trending automatically.</li>
        <li>Like and bookmark posts to save them for later.</li>
      </ul>
    </Section>

    <Section icon={<Shield size={16} />} title="Account Security">
      <ul className="list-disc list-inside space-y-1">
        <li>Use a strong password with at least 8 characters, one uppercase letter, and one number.</li>
        <li>Your session uses short-lived access tokens — they refresh automatically every 15 minutes.</li>
        <li>Logging out immediately invalidates your session on all devices.</li>
      </ul>
    </Section>

    <Section icon={<MessageCircle size={16} />} title="Frequently Asked Questions">
      <div className="space-y-3">
        <Faq
          q="How do I reset my password?"
          a="Password reset is coming soon. For now, contact support via the Contact page and we'll assist you within 24 hours."
        />
        <Faq
          q="Can I delete a post?"
          a="Yes — click the ··· menu on any of your own posts and select Delete. Posts are soft-deleted and removed from all feeds immediately."
        />
        <Faq
          q="Why isn't my post appearing in search?"
          a="Search indexes are updated in real time. If your post doesn't appear, try adding relevant hashtags and refreshing after a few seconds."
        />
        <Faq
          q="How do notifications work?"
          a="ConnectX uses real-time WebSockets. You'll receive instant in-app notifications for likes, new followers, and mentions — no refresh needed."
        />
      </div>
    </Section>

    <Section icon={<LifeBuoy size={16} />} title="Still need help?">
      <p>
        Our support team is available Monday – Friday, 9 AM – 6 PM UTC. Reach us through the{' '}
        <strong>Contact</strong> page and we'll get back to you as soon as possible.
      </p>
    </Section>
  </>
)
