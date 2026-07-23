import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import AuthLayout from './AuthLayout'
import Button from '../components/ui/Button'

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setLoading(true)
    try {
      await signup(fullName, email, password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create your account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <h2 className="font-display text-2xl text-ink-900 mb-1">Create your account</h2>
      <p className="text-sm text-slate-500 mb-7">Free to start. Your data stays yours.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full name</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-md border border-ledger-300 bg-white px-3.5 py-2.5 text-sm focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none"
            placeholder="Aarav Sharma"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-ledger-300 bg-white px-3.5 py-2.5 text-sm focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-ledger-300 bg-white px-3.5 py-2.5 text-sm focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 text-sm text-rust-500 bg-rust-500/5 border border-rust-500/20 rounded-md px-3 py-2.5">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <Button type="submit" disabled={loading} className="w-full" variant="primary">
          <UserPlus size={16} />
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="text-sm text-slate-500 mt-8 text-center">
        Already have an account?{' '}
        <Link to="/login" className="text-ink-900 font-semibold hover:text-brass-600">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
