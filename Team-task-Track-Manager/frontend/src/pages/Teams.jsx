import { useEffect, useState } from 'react'
import { Plus, Users, Trash2, Edit3 } from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../utils/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import Modal from '../components/Modal.jsx'

export default function Teams() {
  const { isAdmin } = useAuth()
  const [teams, setTeams] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)   // null | team object
  const [showCreate, setShowCreate] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [t, u] = await Promise.all([
        api.get('/api/teams'),
        api.get('/api/users'),
      ])
      setTeams(t.data)
      setUsers(u.data)
    } catch (err) {
      toast.error('Failed to load teams')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const onDelete = async (id) => {
    if (!confirm('Delete this team?')) return
    try {
      await api.delete(`/api/teams/${id}`)
      setTeams((arr) => arr.filter((t) => t.id !== id))
      toast.success('Team deleted')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {isAdmin ? 'Organize people into reusable groups.' : 'Teams you belong to.'}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={18} /> New Team
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={32} /></div>
      ) : teams.length === 0 ? (
        <div className="card text-center py-16">
          <Users size={42} className="mx-auto text-gray-400 mb-3" />
          <p className="font-semibold">No teams yet</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isAdmin ? 'Create a team to group members together.' : 'You haven\'t been added to any team.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((team) => {
            const memberObjs = (team.members || [])
              .map((mid) => users.find((u) => u.id === mid))
              .filter(Boolean)
            return (
              <div key={team.id} className="card group hover:shadow-xl hover:-translate-y-0.5 transition-all">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-lg truncate">{team.name}</h3>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditing(team)}
                        className="text-gray-400 hover:text-brand-500 transition p-1"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        onClick={() => onDelete(team.id)}
                        className="text-gray-400 hover:text-red-500 transition p-1"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 min-h-[2.5rem]">
                  {team.description || 'No description.'}
                </p>

                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
                  <p className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold mb-2">
                    {memberObjs.length} member{memberObjs.length !== 1 ? 's' : ''}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {memberObjs.slice(0, 6).map((u) => (
                      <div
                        key={u.id}
                        title={`${u.name} (${u.email})`}
                        className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500 to-brand-700
                                   flex items-center justify-center text-white text-xs font-bold
                                   ring-2 ring-white dark:ring-[#120a22]"
                      >
                        {u.name[0]?.toUpperCase()}
                      </div>
                    ))}
                    {memberObjs.length > 6 && (
                      <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-white/10
                                      flex items-center justify-center text-xs font-bold
                                      text-gray-600 dark:text-gray-300">
                        +{memberObjs.length - 6}
                      </div>
                    )}
                    {memberObjs.length === 0 && (
                      <p className="text-xs text-gray-400">No members yet</p>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <TeamFormModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        users={users}
        onSaved={(t) => setTeams((arr) => [t, ...arr])}
      />

      <TeamFormModal
        open={!!editing}
        team={editing}
        onClose={() => setEditing(null)}
        users={users}
        onSaved={(t) => setTeams((arr) => arr.map((x) => (x.id === t.id ? t : x)))}
      />
    </div>
  )
}

function TeamFormModal({ open, onClose, users, team, onSaved }) {
  const editMode = !!team
  const [form, setForm] = useState({ name: '', description: '', members: [] })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (team) {
      setForm({
        name: team.name || '',
        description: team.description || '',
        members: team.members || [],
      })
    } else {
      setForm({ name: '', description: '', members: [] })
    }
  }, [team, open])

  const toggleMember = (id) =>
    setForm((f) => ({
      ...f,
      members: f.members.includes(id)
        ? f.members.filter((x) => x !== id)
        : [...f.members, id],
    }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description,
        members: form.members,
      }
      const res = editMode
        ? await api.put(`/api/teams/${team.id}`, payload)
        : await api.post('/api/teams', payload)
      toast.success(editMode ? 'Team updated' : 'Team created')
      onSaved(res.data)
      onClose()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={editMode ? 'Edit team' : 'Create new team'}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input
            required
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Engineering"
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
        <div>
          <label className="label">Members</label>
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
                  checked={form.members.includes(u.id)}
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
            {busy ? <Spinner size={16} className="!text-white" /> : (editMode ? 'Save changes' : 'Create team')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
