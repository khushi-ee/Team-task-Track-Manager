import { useEffect, useMemo, useState } from 'react'
import { Plus, ListChecks, Trash2, Filter } from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import Modal from '../components/Modal.jsx'
import {
  StatusBadge, PriorityBadge, TASK_STATUSES, PRIORITIES,
} from '../components/Badges.jsx'

export default function Tasks() {
  const { user, isAdmin } = useAuth()

  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterProject, setFilterProject] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const [t, p, u] = await Promise.all([
        api.get('/api/tasks'),
        api.get('/api/projects'),
        api.get('/api/users'),
      ])
      setTasks(t.data)
      setProjects(p.data)
      setUsers(u.data)
    } catch (err) {
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const onStatusChange = async (task, status) => {
    try {
      const res = await api.patch(`/api/tasks/${task.id}/status`, { status })
      setTasks((arr) => arr.map((t) => (t.id === task.id ? res.data : t)))
      toast.success('Status updated')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to update')
    }
  }

  const onDelete = async (taskId) => {
    if (!confirm('Delete this task?')) return
    try {
      await api.delete(`/api/tasks/${taskId}`)
      setTasks((arr) => arr.filter((t) => t.id !== taskId))
      toast.success('Task deleted')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Delete failed')
    }
  }

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filterStatus !== 'all' && t.status !== filterStatus) return false
      if (filterProject !== 'all' && t.project_id !== filterProject) return false
      return true
    })
  }, [tasks, filterStatus, filterProject])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {isAdmin ? 'All team tasks across projects.' : 'Your assigned tasks and team tasks.'}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={18} /> New Task
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Filter size={14} /> Filters:
        </div>
        <select
          className="input !w-auto !py-2 !text-sm"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="input !w-auto !py-2 !text-sm"
          value={filterProject}
          onChange={(e) => setFilterProject(e.target.value)}
        >
          <option value="all">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <span className="ml-auto text-sm text-gray-500 dark:text-gray-400">
          {filtered.length} of {tasks.length}
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={32} /></div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-16">
          <ListChecks size={42} className="mx-auto text-gray-400 mb-3" />
          <p className="font-semibold">No tasks found</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Try changing your filters or {isAdmin ? 'create a new task.' : 'wait for an admin to assign one.'}
          </p>
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-white/5 text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">Project</th>
                  <th className="px-4 py-3 font-semibold">Assignee</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Deadline</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {isAdmin && <th className="px-4 py-3 font-semibold w-12" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {filtered.map((t) => {
                  const project = projects.find((p) => p.id === t.project_id)
                  const assignee = users.find((u) => u.id === t.assigned_to)
                  const canEditStatus = isAdmin || t.assigned_to === user?.id
                  const overdue =
                    t.deadline &&
                    new Date(t.deadline) < new Date() &&
                    t.status !== 'Completed' && t.status !== 'Skipped'

                  return (
                    <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.03] transition">
                      <td className="px-4 py-3">
                        <p className="font-medium">{t.title}</p>
                        {t.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">{t.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                        {project?.title || <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        {assignee ? (
                          <span className="text-gray-700 dark:text-gray-200">{assignee.name}</span>
                        ) : (
                          <span className="text-gray-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                      <td className={`px-4 py-3 ${overdue ? 'text-red-500 font-medium' : 'text-gray-600 dark:text-gray-300'}`}>
                        {t.deadline ? new Date(t.deadline).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {canEditStatus ? (
                          <select
                            value={t.status}
                            onChange={(e) => onStatusChange(t, e.target.value)}
                            className="input !py-1.5 !text-xs !w-auto"
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge status={t.status} />
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <button
                            onClick={() => onDelete(t.id)}
                            className="text-gray-400 hover:text-red-500 transition"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CreateGlobalTaskModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        projects={projects}
        users={users}
        onCreated={(t) => setTasks((arr) => [t, ...arr])}
      />
    </div>
  )
}

function CreateGlobalTaskModal({ open, onClose, projects, users, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', priority: 'Medium', deadline: '',
    assigned_to: '', project_id: '',
  })
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        priority: form.priority,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        assigned_to: form.assigned_to || null,
        project_id: form.project_id || null,
      }
      const res = await api.post('/api/tasks', payload)
      toast.success('Task created')
      onCreated(res.data)
      setForm({ title: '', description: '', priority: 'Medium', deadline: '', assigned_to: '', project_id: '' })
      onClose()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create new task">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">Title</label>
          <input
            required
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            className="input min-h-[80px]"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Priority</label>
            <select
              className="input"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Deadline</label>
            <input
              type="date"
              className="input"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label className="label">Project</label>
          <select
            className="input"
            value={form.project_id}
            onChange={(e) => setForm({ ...form, project_id: e.target.value })}
          >
            <option value="">— No project —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Assign to</label>
          <select
            className="input"
            value={form.assigned_to}
            onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
          >
            <option value="">— Unassigned —</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? <Spinner size={16} className="!text-white" /> : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
