import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MapPin, Link2, Calendar, Share2, UserPlus, UserMinus, Lock, Eye, EyeOff, MessageSquare, Tag, MessageCircle } from 'lucide-react'
import type { User, Post } from '../../types'
import { PostCard } from '../feed/PostCard'
import { Avatar } from '../../components/ui/Avatar'
import { authApi, postApi, userApi, commentApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import { usePrefsStore } from '../../store/prefsStore'
import { EditProfileModal } from './EditProfileModal'
import { FollowModal } from './FollowModal'

type ProfileTab = 'posts' | 'replies' | 'media'

function normaliseUser(u: Record<string, unknown>): User & { isFollowing?: boolean } {
  return {
    id:         String(u.id ?? u._id ?? ''),
    name:       String(u.name ?? ''),
    username:   String(u.username ?? ''),
    avatar:     String(u.avatar ?? ''),
    coverImage: (u.coverImage as string | undefined) || undefined,
    bio:        (u.bio as string | undefined) || undefined,
    location:   (u.location as string | undefined) || undefined,
    website:    (u.website as string | undefined) || undefined,
    title:      (u.title as string | undefined) || undefined,
    birthdate:  (u.birthdate as string | undefined) || undefined,
    joinedDate: u.createdAt
      ? new Date(u.createdAt as string).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : (u.joinedDate as string | undefined),
    following:  Number(u.following ?? u.followingCount ?? 0),
    followers:  Number(u.followers ?? u.followersCount ?? 0),
    posts:      Number(u.postCount ?? u.postsCount ?? u.posts ?? 0),
    isOnline:   Boolean(u.isOnline ?? false),
    isFollowing: Boolean(u.isFollowing ?? false),
    isBlocked: Boolean(u.isBlocked ?? false),
  }
}

// ── Privacy badge ─────────────────────────────────────────────────────────────
const PrivacyBadge: React.FC<{ label: string; active: boolean; icon: React.ElementType; activeColor?: string }> = ({
  label, active, icon: Icon, activeColor = '#10b981',
}) => (
  <span
    className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full border"
    style={{
      background: active ? `${activeColor}12` : 'var(--bg-tertiary)',
      borderColor: active ? `${activeColor}40` : 'var(--border)',
      color: active ? activeColor : 'var(--text-muted)',
    }}
  >
    <Icon size={10} />
    {label}
  </span>
)

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username?: string }>()
  const navigate = useNavigate()
  const { user: me, updateUser } = useAuthStore()
  const { privacy } = usePrefsStore()
  const [profile, setProfile] = useState<(User & { isFollowing?: boolean }) | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts')
  const [replies, setReplies] = useState<any[]>([])
  const [loadingReplies, setLoadingReplies] = useState(false)
  const [loading, setLoading] = useState(true)
  const [followLoading, setFollowLoading] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null)
  const [shareToast, setShareToast] = useState(false)

  // We are viewing our own profile if there's no username param, OR if the username matches our own
  const isOwnProfile = !username || (me && username.toLowerCase() === me.username.toLowerCase())

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true)
      try {
        let u: User & { isFollowing?: boolean }
        if (isOwnProfile) {
          const meRes = await authApi.me()
          const raw = meRes.data.data.user as unknown as Record<string, unknown>
          u = normaliseUser(raw)
        } else {
          // Fetching someone else
          const userRes = await userApi.getUser(username!)
          const raw = userRes.data.data.user as unknown as Record<string, unknown>
          u = normaliseUser(raw)
        }
        
        setProfile(u)
        
        const postsRes = await postApi.getUserPosts(u.id)
        setPosts(postsRes.data.data.posts)
      } catch (err) {
        // If user not found, we could redirect to feed or show an error
        navigate('/feed')
      }
      finally { setLoading(false) }
    }
    loadProfile()
  }, [me, username, isOwnProfile, navigate])

  // Fetch replies when switching to the replies tab
  useEffect(() => {
    if (activeTab === 'replies' && profile && replies.length === 0) {
      const loadReplies = async () => {
        setLoadingReplies(true)
        try {
          const res = await commentApi.getUserComments(profile.id)
          setReplies(res.data.data.comments)
        } catch (err) {
          console.error('Failed to fetch replies', err)
        } finally {
          setLoadingReplies(false)
        }
      }
      loadReplies()
    }
  }, [activeTab, profile, replies.length])

  const handleFollow = async () => {
    if (!profile) return
    setFollowLoading(true)
    try {
      if (profile.isFollowing) {
        await userApi.unfollow(profile.id)
        setProfile((p) => p ? { ...p, isFollowing: false, followers: p.followers - 1 } : p)
      } else {
        await userApi.follow(profile.id)
        setProfile((p) => p ? { ...p, isFollowing: true, followers: p.followers + 1 } : p)
      }
    } catch { /* silent */ }
    finally { setFollowLoading(false) }
  }

  const handleUnblock = async () => {
    if (!profile) return
    setFollowLoading(true)
    try {
      await userApi.unblock(profile.id)
      setProfile((p) => p ? { ...p, isBlocked: false } : p)
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to unblock user. Please try again.')
    } finally {
      setFollowLoading(false)
    }
  }

  const handleBlock = async () => {
    if (!profile) return
    if (!confirm(`Are you sure you want to block ${profile.name}? They won't be able to message you.`)) return
    setFollowLoading(true)
    try {
      await userApi.block(profile.id)
      setProfile((p) => p ? { ...p, isBlocked: true, isFollowing: false } : p)
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to block user. Please try again.')
    } finally {
      setFollowLoading(false)
    }
  }

  const handleShare = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/profile`).catch(() => {})
    setShareToast(true)
    setTimeout(() => setShareToast(false), 2000)
  }

  function fmt(n: number) {
    if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'K'
    return String(n)
  }

  if (loading || !profile) {
    return (
      <div className="max-w-[700px] mx-auto py-12 flex justify-center">
        <div className="w-8 h-8 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const mediaPosts = posts.flatMap((p) => p.images ?? [])

  return (
    <div className="max-w-[700px] mx-auto">
        {/* Cover — dynamic based on EditProfileModal choice */}
        <div
          className="h-[200px] flex items-center justify-center relative overflow-hidden"
          style={{
            background: profile.coverImage && profile.coverImage.startsWith('linear')
              ? profile.coverImage
              : 'linear-gradient(135deg, var(--brand-light) 0%, var(--bg-tertiary) 100%)',
          }}
        >
          {profile.coverImage && !profile.coverImage.startsWith('linear') && (
            <img src={profile.coverImage} alt="cover" className="w-full h-full object-cover" />
          )}
        </div>

      {/* Profile card */}
      <div className="card -mt-6 mx-4 p-6 relative animate-slide-up">
        <div className="flex items-end justify-between mb-4">
          <div className="-mt-14">
            <Avatar
              src={profile.avatar}
              name={profile.name}
              size="xl"
              // For own profile: respect showOnlineStatus pref; for others: use their actual status
              isOnline={isOwnProfile ? privacy.showOnlineStatus : profile.isOnline}
              className="ring-4 ring-[var(--bg-primary)]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all hover:bg-[var(--bg-secondary)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              <Share2 size={14} />
              {shareToast ? 'Copied!' : 'Share'}
            </button>
            {isOwnProfile ? (
              <button onClick={() => setShowEditModal(true)} className="btn-primary">Edit Profile</button>
            ) : profile.isBlocked ? (
              <button onClick={handleUnblock} disabled={followLoading} className="btn-primary flex items-center gap-2">
                Unblock
              </button>
            ) : (
              // Allow Messages pref hides the message button for own account
              <div className="flex items-center gap-2">
                <button onClick={() => navigate('/messages', { state: { targetUser: profile } })} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all hover:bg-[var(--bg-secondary)]" style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
                  <MessageCircle size={14} /> Message
                </button>
                <button onClick={handleFollow} disabled={followLoading} className="btn-primary flex items-center gap-2">
                  {profile.isFollowing ? <><UserMinus size={14} /> Unfollow</> : <><UserPlus size={14} /> Follow</>}
                </button>
                <button onClick={handleBlock} disabled={followLoading} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all hover:bg-red-50 hover:text-red-600 hover:border-red-200" style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
                  Block
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Profile info — always shown (no inline edit form) */}
        <div className="mb-4">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h2 className="font-display font-bold text-xl leading-tight" style={{ color: 'var(--text-primary)' }}>{profile.name}</h2>
            {isOwnProfile && privacy.privateAccount && (
              <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
                <Lock size={11} /> Private
              </span>
            )}
          </div>
          <p className="text-sm mb-2" style={{ color: 'var(--text-muted)' }}>@{profile.username}</p>
          {profile.bio && <p className="text-sm leading-relaxed mb-3" style={{ color: 'var(--text-secondary)' }}>{profile.bio}</p>}
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-4 mb-4">
          {profile.location && (
            <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}><MapPin size={13} /> {profile.location}</span>
          )}
          {profile.website && (
            <a href={`https://${profile.website}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs hover:underline" style={{ color: 'var(--brand)' }}>
              <Link2 size={13} /> {profile.website}
            </a>
          )}
          {profile.joinedDate && (
            <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}><Calendar size={13} /> Joined {profile.joinedDate}</span>
          )}
          {/* Activity status — only shown if pref is on */}
          {isOwnProfile && privacy.showActivity && (
            <span className="flex items-center gap-1.5 text-xs font-medium" style={{ color: '#10b981' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Active now
            </span>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 border-t border-[var(--border)] pt-4 mb-4">
          {[
            { label: 'Following', value: profile.following, type: 'following' as const },
            { label: 'Followers', value: profile.followers, type: 'followers' as const },
            { label: 'Posts', value: profile.posts, type: null },
          ].map(({ label, value, type }) => (
            <div
              key={label}
              onClick={() => type && setFollowModal(type)}
              className={`transition-opacity ${type ? 'cursor-pointer hover:opacity-75' : ''}`}
            >
              <span className="font-display font-bold text-base" style={{ color: 'var(--text-primary)' }}>{fmt(value)}</span>
              <span className="ml-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>{label}</span>
            </div>
          ))}
        </div>

        {/* Privacy badges (own profile only) */}
        {isOwnProfile && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--border)]">
            <PrivacyBadge label="Online visible"   active={privacy.showOnlineStatus} icon={privacy.showOnlineStatus ? Eye : EyeOff} />
            <PrivacyBadge label="Activity visible" active={privacy.showActivity}     icon={Eye} />
            <PrivacyBadge label="Tagging allowed"  active={privacy.allowTagging}     icon={Tag} />
            <PrivacyBadge label="Messages open"    active={privacy.allowMessages}    icon={MessageSquare} />
          </div>
        )}

        {/* Private account warning banner */}
        {isOwnProfile && privacy.privateAccount && (
          <div className="mt-3 flex items-start gap-2 px-3 py-2.5 rounded-xl" style={{ background: '#fef3c7', border: '1px solid #fde68a' }}>
            <Lock size={13} style={{ color: '#92400e', flexShrink: 0, marginTop: 1 }} />
            <p className="text-xs" style={{ color: '#92400e' }}>
              <strong>Private account:</strong> Only your approved followers can see your posts and activity.
            </p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center px-4 mt-4 border-b border-[var(--border)] bg-[var(--bg-primary)] rounded-t-xl">
        {(['posts', 'replies', 'media'] as ProfileTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="relative px-5 py-3.5 text-sm font-medium capitalize transition-colors"
            style={{ color: activeTab === tab ? 'var(--brand)' : 'var(--text-muted)' }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {activeTab === tab && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full" style={{ background: 'var(--brand)' }} />
            )}
          </button>
        ))}
      </div>

      <div className="px-4 py-4 flex flex-col gap-3">
        {activeTab === 'posts' && (
          posts.length === 0
            ? <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No posts yet</div>
            : posts.map((p) => <PostCard key={p.id} post={p} onDeleted={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />)
        )}
        {activeTab === 'replies' && (
          loadingReplies ? (
            <div className="py-12 flex justify-center">
              <div className="w-6 h-6 border-2 border-[var(--brand)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : replies.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No replies yet</div>
          ) : (
            <div className="flex flex-col gap-3">
              {replies.map((reply) => (
                <div key={reply.id} className="card p-4 animate-slide-up relative">
                  {/* Link wrapper could go here if we had single post view */}
                  
                  {/* Replied to snippet */}
                  {reply.post && (
                    <div className="mb-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] flex items-start gap-2 opacity-80 hover:opacity-100 transition-opacity cursor-pointer">
                      <Avatar src={reply.post.author?.avatar} name={reply.post.author?.name} size="xs" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{reply.post.author?.name}</p>
                        <p className="text-xs line-clamp-1 mt-0.5" style={{ color: 'var(--text-muted)' }}>{reply.post.content}</p>
                      </div>
                    </div>
                  )}
                  {/* The reply */}
                  <div className="flex gap-3">
                    <Avatar src={reply.author.avatar} name={reply.author.name} size="md" />
                    <div className="flex-1 mt-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{reply.author.name}</span>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {new Date(reply.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{reply.content}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
        {activeTab === 'media' && (
          mediaPosts.length === 0
            ? <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No media yet</div>
            : <div className="grid grid-cols-3 gap-2">
                {mediaPosts.map((img, i) => (
                  <img key={i} src={img} alt="" className="w-full aspect-square object-cover rounded-xl" />
                ))}
              </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <EditProfileModal
          profile={profile}
          onClose={() => setShowEditModal(false)}
          onSaved={(updated) => {
            setProfile((p) => p ? { ...p, ...updated } : p)
          }}
        />
      )}

      {/* Follow Modal */}
      {followModal && profile && (
        <FollowModal
          type={followModal}
          userId={profile.id}
          isPrivate={!isOwnProfile && !!(profile as any).isPrivate}
          onClose={() => setFollowModal(null)}
        />
      )}
    </div>
  )
}
