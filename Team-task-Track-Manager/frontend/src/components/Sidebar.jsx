import { NavLink } from 'react-router-dom'
import { LayoutDashboard, FolderKanban, ListChecks, Users, Sparkles } from 'lucide-react'

const items = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/teams', label: 'Teams', icon: Users },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          onClick={onClose}
          className="lg:hidden fixed inset-0 z-30 bg-black/50 backdrop-blur-sm"
        />
      )}
      <aside
        className={`
          fixed lg:sticky top-0 left-0 z-40
          h-screen w-64 shrink-0
          glass-strong border-r border-gray-200 dark:border-white/10
          transition-transform duration-300
          ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-16 flex items-center gap-2 px-6 border-b border-gray-200 dark:border-white/10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-900/30">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">Taskly</h1>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-widest">Team Manager</p>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all
                 ${
                   isActive
                     ? 'bg-gradient-to-r from-brand-600/20 to-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/30'
                     : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5'
                 }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-4 left-4 right-4 text-xs text-gray-400 dark:text-gray-500">
          <div className="card !p-3 !rounded-xl">
            <p className="font-medium text-gray-700 dark:text-gray-200">Pro tip</p>
            <p className="mt-0.5">Use the dashboard to track team progress in real time.</p>
          </div>
        </div>
      </aside>
    </>
  )
}
