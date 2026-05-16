import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, FolderKanban, Trash2, Calendar, Users } from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import Modal from '../components/Modal.jsx'

export default function Projects() {
  const { isAdmin } = useAuth()
  const [projects, setProjects] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [p, u] = await Promise.all([
        api.get('/api/projects'),
        api.get('/api/users'),
      ])
      setProjects(p.data)
      setUsers(u.data)
    } catch (err) {
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this project and all its tasks?')) return
    try {
      await api.delete(`/api/projects/${id}`)
      toast.success('Project deleted')
      setProjects((arr) => arr.filter((p) => p.id !== id))
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {isAdmin ? 'Manage all team projects.' : 'Projects you belong to.'}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={18} /> New Project
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={32} /></div>
      ) : projects.length === 0 ? (
        <div className="card text-center py-16">
          <FolderKanban size={42} className="mx-auto text-gray-400 mb-3" />
          <p className="font-semibold">No projects yet</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isAdmin ? 'Click "New Project" to create your first one.' : 'Ask an admin to add you to a project.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} users={users} isAdmin={isAdmin} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <CreateProjectModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        users={users}
        onCreated={(p) => setProjects((arr) => [p, ...arr])}
      />
    </div>
  )
}

function ProjectCard({ project, users, isAdmin, onDelete }) {
  const memberNames = (project.team_members || [])
    .map((id) => users.find((u) => u.id === id)?.name)
    .filter(Boolean)

  return (
    <div className="card group hover:shadow-xl hover:-translate-y-0.5 transition-all">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/projects/${project.id}`} className="flex-1 min-w-0">
          <h3 className="font-semibold text-lg truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition">
            {project.title}
          </h3>
        </Link>
        {isAdmin && (
          <button
            onClick={() => onDelete(project.id)}
            className="text-gray-400 hover:text-red-500 transition p-1"
            aria-label="Delete"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 min-h-[2.5rem]">
        {project.description || 'No description provided.'}
      </p>

      <div className="mt-4 space-y-2 text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-2">
          <Calendar size={13} />
          <span>{project.deadline ? new Date(project.deadline).toLocaleDateString() : 'No deadline'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users size={13} />
          <span>{memberNames.length} member{memberNames.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-medium">Progress</span>
          <span className="font-semibold text-brand-600 dark:text-brand-400">{Math.round(project.progress || 0)}%</span>
        </div>
        <div className="w-full h-1.5 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-700"
            style={{ width: `${project.progress || 0}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function CreateProjectModal({ open, onClose, users, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', deadline: '', team_members: [] })
  const [busy, setBusy] = useState(false)

  const toggleMember = (id) =>
    setForm((f) => ({
      ...f,
      team_members: f.team_members.includes(id)
        ? f.team_members.filter((x) => x !== id)
        : [...f.team_members, id],
    }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        team_members: form.team_members,
      }
      const res = await api.post('/api/projects', payload)
      toast.success('Project created')
      onCreated(res.data)
      setForm({ title: '', description: '', deadline: '', team_members: [] })
      onClose()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create new project">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">Title</label>
          <input
            required
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Q4 marketing campaign"
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            className="input min-h-[90px]"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What is this project about?"
          />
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
        <div>
          <label className="label">Team members</label>
          <div className="max-h-48 overflow-y-auto rounded-xl border border-gray-200 dark:border-white/10 divide-y divide-gray-100 dark:divide-white/5">
            {users.length === 0 && (
              <p className="text-sm text-gray-500 p-3">No users available.</p>
            )}
            {users.map((u) => (
              <label
                key={u.id}
                className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={form.team_members.includes(u.id)}
                  onChange={() => toggleMember(u.id)}
                  className="accent-brand-500"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{u.name}</p>
                  <p className="text-xs text-gray-500 truncate">{u.email}</p>
                </div>
                <span className="text-[10px] uppercase tracking-wider text-gray-400">{u.role}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? <Spinner size={16} className="!text-white" /> : 'Create project'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
