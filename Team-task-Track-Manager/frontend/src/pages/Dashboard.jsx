import { useEffect, useState } from 'react'
import {
  FolderKanban, ListChecks, Clock, CheckCircle2, XCircle,
  Loader2, AlertTriangle, Send, SkipForward,
} from 'lucide-react'

import api from '../utils/api.js'
import Spinner from '../components/Spinner.jsx'
import { StatusBadge } from '../components/Badges.jsx'

const CARDS = [
  { key: 'total_projects', label: 'Total Projects', icon: FolderKanban, color: 'from-brand-500 to-brand-700' },
  { key: 'total_tasks', label: 'Total Tasks', icon: ListChecks, color: 'from-fuchsia-500 to-purple-700' },
  { key: 'pending', label: 'Pending', icon: Clock, color: 'from-amber-400 to-yellow-600' },
  { key: 'ongoing', label: 'Ongoing', icon: Loader2, color: 'from-blue-500 to-indigo-700' },
  { key: 'submitted', label: 'Submitted', icon: Send, color: 'from-purple-500 to-violet-700' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, color: 'from-emerald-500 to-green-700' },
  { key: 'rejected', label: 'Rejected', icon: XCircle, color: 'from-rose-500 to-red-700' },
  { key: 'skipped', label: 'Skipped', icon: SkipForward, color: 'from-gray-500 to-gray-700' },
]

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/dashboard/stats')
      .then((res) => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>
  if (!stats) return <p className="text-center text-gray-500">Unable to load dashboard.</p>

  const completionRate =
    stats.total_tasks > 0 ? Math.round((stats.completed / stats.total_tasks) * 100) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          A bird's-eye view of your team's progress.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {CARDS.map(({ key, label, icon: Icon, color }) => (
          <div key={key} className="card relative overflow-hidden group">
            <div className={`absolute -top-6 -right-6 w-24 h-24 rounded-full bg-gradient-to-br ${color} opacity-20 group-hover:opacity-30 transition`} />
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">{label}</p>
                <p className="text-3xl font-bold mt-2">{stats[key] ?? 0}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
                <Icon size={18} className="text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Overdue + completion */}
        <div className="card lg:col-span-1">
          <h3 className="text-lg font-semibold mb-4">Health</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-red-500/10 border border-red-500/20">
              <div className="flex items-center gap-3">
                <AlertTriangle className="text-red-500" />
                <div>
                  <p className="font-semibold">Overdue tasks</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Past deadline & not completed</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-red-500">{stats.overdue}</span>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold">Completion rate</p>
                <span className="text-2xl font-bold text-emerald-500">{completionRate}%</span>
              </div>
              <div className="w-full h-2 bg-emerald-900/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-700"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Recent activity */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Recent activity</h3>
          {stats.recent_activity?.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">
              No activity yet — create your first task to get started.
            </p>
          ) : (
            <ul className="space-y-2">
              {stats.recent_activity?.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl
                             hover:bg-gray-100 dark:hover:bg-white/5 transition"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{t.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {t.updated_at ? new Date(t.updated_at).toLocaleString() : '—'}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
