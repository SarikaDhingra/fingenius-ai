import { useEffect, useState, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, Target, Plane, Laptop, Shield, PartyPopper, Trash2 } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../lib/format'

const ICONS = { target: Target, plane: Plane, laptop: Laptop, shield: Shield }

export default function Goals() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [saving, setSaving] = useState(false)
  const [contributing, setContributing] = useState({})

  const load = useCallback(async () => {
    const res = await api.listGoals()
    setGoals(res.data)
  }, [])

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [load])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.createGoal({ name, target_amount: parseFloat(target), icon: 'target' })
      setName(''); setTarget(''); setFormOpen(false)
      await load()
    } finally {
      setSaving(false)
    }
  }

  const handleContribute = async (goalId) => {
    const amount = parseFloat(contributing[goalId])
    if (!amount || amount <= 0) return
    await api.contributeGoal(goalId, amount)
    setContributing((c) => ({ ...c, [goalId]: '' }))
    await load()
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this goal?')) return
    await api.deleteGoal(id)
    await load()
  }

  return (
    <>
      <Topbar
        title="Savings Goals"
        subtitle="Give your savings a destination."
        onMenuClick={openSidebar}
        action={<Button onClick={() => setFormOpen((v) => !v)}><Plus size={16} /> New goal</Button>}
      />

      <main className="p-5 lg:p-8 max-w-7xl mx-auto space-y-5">
        {formOpen && (
          <Card>
            <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Goal name</label>
                <input
                  required value={name} onChange={(e) => setName(e.target.value)}
                  className="rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm outline-none focus:border-brass-500 w-56"
                  placeholder="e.g. Emergency Fund"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Target amount</label>
                <input
                  type="number" min="1" required value={target} onChange={(e) => setTarget(e.target.value)}
                  className="rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm font-nums outline-none focus:border-brass-500 w-40"
                  placeholder="e.g. 100000"
                />
              </div>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create goal'}</Button>
            </form>
          </Card>
        )}

        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading…</div>
        ) : goals.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {goals.map((g) => {
              const Icon = ICONS[g.icon] || Target
              const complete = g.percent_complete >= 100
              return (
                <Card key={g.id} className="relative">
                  <button
                    onClick={() => handleDelete(g.id)}
                    className="absolute top-4 right-4 p-1.5 rounded hover:bg-rust-500/10 text-slate-400 hover:text-rust-500"
                    aria-label="Delete goal"
                  >
                    <Trash2 size={14} />
                  </button>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${complete ? 'bg-brass-500/15 text-brass-600' : 'bg-sage-500/10 text-sage-600'}`}>
                      {complete ? <PartyPopper size={18} /> : <Icon size={18} />}
                    </div>
                    <div>
                      <div className="font-display text-base text-ink-900">{g.name}</div>
                      <div className="text-xs text-slate-500">
                        {formatCurrency(g.saved_amount, user?.currency)} of {formatCurrency(g.target_amount, user?.currency)}
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-ledger-100 overflow-hidden mb-1">
                    <div
                      className={`h-full rounded-full ${complete ? 'bg-brass-500' : 'bg-sage-500'}`}
                      style={{ width: `${Math.min(g.percent_complete, 100)}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-500 mb-4">{g.percent_complete}% complete{complete && ' — goal reached! 🎉'}</div>

                  {!complete && (
                    <div className="flex gap-2">
                      <input
                        type="number" min="1" placeholder="Add amount"
                        value={contributing[g.id] || ''}
                        onChange={(e) => setContributing((c) => ({ ...c, [g.id]: e.target.value }))}
                        className="flex-1 rounded-md border border-ledger-300 px-3 py-2 text-sm font-nums outline-none focus:border-brass-500"
                      />
                      <Button variant="outline" onClick={() => handleContribute(g.id)}>Add</Button>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        ) : (
          <Card>
            <EmptyState
              icon={Target}
              title="No savings goals yet"
              description="Create a goal like an emergency fund, a trip, or a purchase, and track contributions toward it."
              action={<Button onClick={() => setFormOpen(true)}>Create your first goal</Button>}
            />
          </Card>
        )}
      </main>
    </>
  )
}
