import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Home, Bell, User, Settings, LogOut, Diamond, Lock, MessageCircle } from 'lucide-react'
import clsx from 'clsx'
import { useAuthStore } from '../../store/authStore'
import { usePrefsStore } from '../../store/prefsStore'
import { Avatar } from '../ui/Avatar'

const navItems = [
  { icon: Home,  label: 'Feed',          to: '/feed' },
  { icon: MessageCircle, label: 'Messages', to: '/messages' },
  { icon: Bell,  label: 'Notifications', to: '/notifications' },
  { icon: User,  label: 'Profile',       to: '/profile' },
]

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore()
  const { privacy } = usePrefsStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/auth')
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-[200px] flex flex-col py-6 px-3 border-r border-[var(--border)] bg-[var(--bg-primary)] z-20">
      <div className="flex items-center gap-2.5 px-3 mb-8">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand)' }}>
          <Diamond size={16} className="text-white" fill="white" />
        </div>
        <span className="font-display font-bold text-lg" style={{ color: 'var(--text-primary)' }}>ConnectX</span>
      </div>

      <nav className="flex-1 flex flex-col gap-1">
        {navItems.map(({ icon: Icon, label, to }) => (
          <NavLink key={to} to={to} className={({ isActive }) => clsx('nav-link', { active: isActive })}>
            <Icon size={18} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-[var(--border)] pt-4">
        <NavLink to="/settings" className={({ isActive }) => clsx('nav-link', { active: isActive })}>
          <Settings size={18} /><span>Settings</span>
        </NavLink>
        <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all duration-150 cursor-pointer">
          <LogOut size={18} /><span>Logout</span>
        </button>
        {user && (
          <div className="flex items-center gap-2.5 px-2 pt-3 mt-1">
            {/* Online dot respects showOnlineStatus preference */}
            <Avatar src={user.avatar} name={user.name} size="sm" isOnline={privacy.showOnlineStatus} />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{user.name}</p>
                {privacy.privateAccount && (
                  <Lock size={10} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                )}
              </div>
              <p className="text-xs truncate" style={{ color: privacy.showActivity ? '#10b981' : 'var(--text-muted)' }}>
                {privacy.showActivity ? '● Active now' : '@' + user.username}
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
