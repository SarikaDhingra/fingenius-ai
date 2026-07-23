import { useEffect, useState, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, PiggyBank, Trash2, AlertTriangle } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import GaugeChart from '../components/ui/GaugeChart'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../lib/format'

const CATEGORIES = ['Food', 'Rent', 'Travel', 'Shopping', 'Healthcare', 'Entertainment', 'Bills', 'Education']

export default function BudgetPlanner() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [category, setCategory] = useState(CATEGORIES[0])
  const [limit, setLimit] = useState('')
  const [saving, setSaving] = useState(false)

  const currentMonth = new Date().toISOString().slice(0, 7)

  const load = useCallback(async () => {
    const res = await api.listBudgets(currentMonth)
    setBudgets(res.data)
  }, [currentMonth])

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [load])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.createBudget({ category, monthly_limit: parseFloat(limit), month: currentMonth })
      setLimit('')
      setFormOpen(false)
      await load()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Remove this budget?')) return
    await api.deleteBudget(id)
    await load()
  }

  return (
    <>
      <Topbar
        title="Budget Planner"
        subtitle={`Set monthly limits and track category-wise usage — ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
        onMenuClick={openSidebar}
        action={<Button onClick={() => setFormOpen((v) => !v)}><Plus size={16} /> New budget</Button>}
      />

      <main className="p-5 lg:p-8 max-w-7xl mx-auto space-y-5">
        {formOpen && (
          <Card>
            <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
                <select
                  value={category} onChange={(e) => setCategory(e.target.value)}
                  className="rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm bg-white outline-none focus:border-brass-500"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Monthly limit</label>
                <input
                  type="number" min="1" step="1" required value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className="rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm font-nums outline-none focus:border-brass-500 w-40"
                  placeholder="e.g. 10000"
                />
              </div>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save budget'}</Button>
            </form>
          </Card>
        )}

        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading…</div>
        ) : budgets.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {budgets.map((b) => (
              <Card key={b.id} className="relative">
                <button
                  onClick={() => handleDelete(b.id)}
                  className="absolute top-4 right-4 p-1.5 rounded hover:bg-rust-500/10 text-slate-400 hover:text-rust-500"
                  aria-label="Delete budget"
                >
                  <Trash2 size={14} />
                </button>
                <div className="flex flex-col items-center">
                  <GaugeChart
                    percent={b.percent_used}
                    status={b.status}
                    label={b.category}
                    sublabel={`${formatCurrency(b.spent, user?.currency)} of ${formatCurrency(b.monthly_limit, user?.currency)}`}
                  />
                  {b.status === 'over_budget' && (
                    <div className="flex items-center gap-1.5 text-xs text-rust-500 mt-3 bg-rust-500/5 rounded-full px-3 py-1">
                      <AlertTriangle size={12} /> Over by {formatCurrency(b.spent - b.monthly_limit, user?.currency)}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              icon={PiggyBank}
              title="No budgets set for this month"
              description="Create a monthly limit per category to see live usage and overspending alerts."
              action={<Button onClick={() => setFormOpen(true)}>Create your first budget</Button>}
            />
          </Card>
        )}
      </main>
    </>
  )
}
