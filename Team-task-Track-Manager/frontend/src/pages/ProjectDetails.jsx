import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, Calendar, Users, Plus, Trash2, Edit3, ListChecks,
} from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import Modal from '../components/Modal.jsx'
import {
  StatusBadge, PriorityBadge, TASK_STATUSES, PRIORITIES,
} from '../components/Badges.jsx'

export default function ProjectDetails() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()

  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateTask, setShowCreateTask] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [p, t, u] = await Promise.all([
        api.get(`/api/projects/${id}`),
        api.get('/api/tasks', { params: { project_id: id } }),
        api.get('/api/users'),
      ])
      setProject(p.data)
      setTasks(t.data)
      setUsers(u.data)
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to load project')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  const onStatusChange = async (task, status) => {
    try {
      const res = await api.patch(`/api/tasks/${task.id}/status`, { status })
      setTasks((arr) => arr.map((t) => (t.id === task.id ? res.data : t)))
      // refresh progress
      api.get(`/api/projects/${id}`).then((r) => setProject(r.data)).catch(() => {})
      toast.success('Status updated')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to update')
    }
  }

  const onDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return
    try {
      await api.delete(`/api/tasks/${taskId}`)
      setTasks((arr) => arr.filter((t) => t.id !== taskId))
      api.get(`/api/projects/${id}`).then((r) => setProject(r.data)).catch(() => {})
      toast.success('Task deleted')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Delete failed')
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} /></div>
  if (!project) return <p className="text-center text-gray-500">Project not found.</p>

  const memberObjs = (project.team_members || [])
    .map((mid) => users.find((u) => u.id === mid))
    .filter(Boolean)

  return (
    <div className="space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand-500 transition">
        <ArrowLeft size={16} /> Back to projects
      </Link>

      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{project.title}</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              {project.description || 'No description provided.'}
            </p>

            <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} />
                {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'No deadline'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users size={14} />
                {memberObjs.length} member{memberObjs.length !== 1 ? 's' : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ListChecks size={14} />
                {tasks.length} task{tasks.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="w-full sm:w-56">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium">Progress</span>
              <span className="font-semibold text-brand-600 dark:text-brand-400">
                {Math.round(project.progress || 0)}%
              </span>
            </div>
            <div className="w-full h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-700"
                style={{ width: `${project.progress || 0}%` }}
              />
            </div>
          </div>
        </div>

        {memberObjs.length > 0 && (
          <div className="mt-5 pt-5 border-t border-gray-200 dark:border-white/10">
            <p className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold mb-3">
              Team members
            </p>
            <div className="flex flex-wrap gap-2">
              {memberObjs.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-gray-100 dark:bg-white/5
                             border border-gray-200 dark:border-white/10"
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-500 to-brand-700
                                  flex items-center justify-center text-white text-xs font-bold">
                    {u.name[0]?.toUpperCase()}
                  </div>
                  <span className="text-xs font-medium">{u.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-xl font-bold tracking-tight">Tasks</h2>
        {isAdmin && (
          <button onClick={() => setShowCreateTask(true)} className="btn-primary">
            <Plus size={16} /> Add task
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="card text-center py-12">
          <ListChecks size={36} className="mx-auto text-gray-400 mb-2" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No tasks yet for this project.</p>
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-white/5 text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">Assignee</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Deadline</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {isAdmin && <th className="px-4 py-3 font-semibold w-12" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {tasks.map((t) => {
                  const assignee = users.find((u) => u.id === t.assigned_to)
                  const canEditStatus = isAdmin || t.assigned_to === user?.id
                  return (
                    <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.03] transition">
                      <td className="px-4 py-3">
                        <p className="font-medium">{t.title}</p>
                        {t.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">{t.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {assignee ? (
                          <span className="text-gray-700 dark:text-gray-200">{assignee.name}</span>
                        ) : (
                          <span className="text-gray-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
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
                            onClick={() => onDeleteTask(t.id)}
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

      <CreateTaskModal
        open={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        projectId={id}
        users={users}
        onCreated={(t) => {
          setTasks((arr) => [t, ...arr])
          api.get(`/api/projects/${id}`).then((r) => setProject(r.data)).catch(() => {})
        }}
      />
    </div>
  )
}

function CreateTaskModal({ open, onClose, projectId, users, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', priority: 'Medium', deadline: '', assigned_to: '',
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
        project_id: projectId,
      }
      const res = await api.post('/api/tasks', payload)
      toast.success('Task created')
      onCreated(res.data)
      setForm({ title: '', description: '', priority: 'Medium', deadline: '', assigned_to: '' })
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
            placeholder="Write the launch announcement"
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
