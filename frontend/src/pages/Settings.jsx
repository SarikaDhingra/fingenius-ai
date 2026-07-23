import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Save, Check } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY']
const RISK_LEVELS = [
  { value: 'conservative', label: 'Conservative', desc: 'Prioritize capital preservation' },
  { value: 'moderate', label: 'Moderate', desc: 'Balanced growth and stability' },
  { value: 'aggressive', label: 'Aggressive', desc: 'Prioritize long-term growth' },
]

export default function Settings() {
  const { user, updateUser } = useAuth()
  const { openSidebar } = useOutletContext()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [monthlyIncome, setMonthlyIncome] = useState(user?.monthly_income || '')
  const [currency, setCurrency] = useState(user?.currency || 'INR')
  const [riskTolerance, setRiskTolerance] = useState(user?.risk_tolerance || 'moderate')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.updateMe({
        full_name: fullName,
        monthly_income: parseFloat(monthlyIncome) || 0,
        currency,
        risk_tolerance: riskTolerance,
      })
      updateUser(res.data)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Topbar title="Settings" subtitle="Manage your profile and preferences." onMenuClick={openSidebar} />

      <main className="p-5 lg:p-8 max-w-2xl mx-auto">
        <Card>
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full name</label>
              <input
                value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm outline-none focus:border-brass-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
              <input
                value={user?.email || ''} disabled
                className="w-full rounded-md border border-ledger-200 bg-ledger-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Monthly income</label>
                <input
                  type="number" min="0" value={monthlyIncome} onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm font-nums outline-none focus:border-brass-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Currency</label>
                <select
                  value={currency} onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm bg-white outline-none focus:border-brass-500"
                >
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">Investment risk tolerance</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {RISK_LEVELS.map((r) => (
                  <button
                    type="button"
                    key={r.value}
                    onClick={() => setRiskTolerance(r.value)}
                    className={`text-left p-3 rounded-md border transition-colors ${
                      riskTolerance === r.value ? 'border-brass-500 bg-brass-500/5' : 'border-ledger-300 hover:border-ledger-300'
                    }`}
                  >
                    <div className="text-sm font-semibold text-ink-900">{r.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
            </Button>
          </form>
        </Card>
      </main>
    </>
  )
}
