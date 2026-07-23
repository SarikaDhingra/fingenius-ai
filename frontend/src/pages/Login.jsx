import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogIn, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import AuthLayout from './AuthLayout'
import Button from '../components/ui/Button'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not log in. Check your credentials and try again.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = () => {
    setEmail('demo@fingenius.ai')
    setPassword('demo1234')
  }

  return (
    <AuthLayout>
      <h2 className="font-display text-2xl text-ink-900 mb-1">Welcome back</h2>
      <p className="text-sm text-slate-500 mb-7">Log in to see where your money went.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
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
            placeholder="••••••••"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 text-sm text-rust-500 bg-rust-500/5 border border-rust-500/20 rounded-md px-3 py-2.5">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <Button type="submit" disabled={loading} className="w-full" variant="primary">
          <LogIn size={16} />
          {loading ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <button
        onClick={fillDemo}
        className="w-full mt-3 text-xs text-sage-600 hover:text-sage-700 font-medium text-center"
      >
        Use demo account (demo@fingenius.ai)
      </button>

      <p className="text-sm text-slate-500 mt-8 text-center">
        New to FinGenius?{' '}
        <Link to="/signup" className="text-ink-900 font-semibold hover:text-brass-600">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
