import { useState } from 'react'
import { Menu, Moon, Sun, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'

export default function Navbar({ onMenuClick }) {
  const { user, logout, isAdmin } = useAuth()
  const { theme, toggle } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-20 h-16 flex items-center justify-between px-4 lg:px-8
                       glass-strong border-b border-gray-200 dark:border-white/10">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden btn-ghost !p-2.5"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h2 className="text-lg font-semibold tracking-tight">
          Welcome back, <span className="text-brand-600 dark:text-brand-400">{user?.name?.split(' ')[0]}</span>
        </h2>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggle}
          className="btn-ghost !p-2.5"
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl
                       bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10
                       border border-transparent dark:border-white/10 transition"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-brand-700
                            flex items-center justify-center text-white text-sm font-bold">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold leading-tight">{user?.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1">
                {isAdmin && <ShieldCheck size={10} />}
                {user?.role}
              </p>
            </div>
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-56 z-20 glass-strong rounded-xl shadow-xl overflow-hidden animate-fade-in">
                <div className="px-4 py-3 border-b border-gray-200 dark:border-white/10">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <UserIcon size={14} /> {user?.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={() => {
                    setMenuOpen(false)
                    logout()
                    window.location.href = '/login'
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-100 dark:hover:bg-white/5
                             flex items-center gap-2 text-red-600 dark:text-red-400"
                >
                  <LogOut size={14} /> Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
