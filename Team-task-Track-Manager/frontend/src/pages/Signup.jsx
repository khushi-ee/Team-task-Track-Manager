import { useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { UserPlus, Mail, Lock, User, Sparkles, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'

export default function Signup() {
  const { signup, user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' })
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  const onSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setBusy(true)
    try {
      await signup(form.name, form.email, form.password, form.role)
      toast.success('Account created!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Signup failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 app-bg">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl
                          bg-gradient-to-br from-brand-500 to-brand-700 shadow-xl shadow-brand-900/40 mb-4">
            <Sparkles className="text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Join Taskly and start organizing your team</p>
        </div>

        <form onSubmit={onSubmit} className="card !p-8 space-y-5 animate-fade-in">
          <div>
            <label className="label">Full name</label>
            <div className="relative">
              <User size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input pr-10"
                placeholder="Jane Doe"
              />
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input pr-10"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input pr-10"
                placeholder="At least 6 characters"
              />
            </div>
          </div>

          <div>
            <label className="label">Role</label>
            <div className="grid grid-cols-2 gap-2">
              {['member', 'admin'].map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setForm({ ...form, role: r })}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium capitalize border transition-all
                              flex items-center justify-center gap-2
                              ${
                                form.role === r
                                  ? 'bg-gradient-to-r from-brand-600/20 to-brand-500/10 border-brand-500/50 text-brand-700 dark:text-brand-300'
                                  : 'bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300'
                              }`}
                >
                  {r === 'admin' && <ShieldCheck size={14} />}
                  {r}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1.5">
              Admins can create projects, manage teams, and assign tasks.
            </p>
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Spinner size={18} className="!text-white" /> : <><UserPlus size={18} /> Create account</>}
          </button>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            Already registered?{' '}
            <Link to="/login" className="text-brand-600 dark:text-brand-400 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
