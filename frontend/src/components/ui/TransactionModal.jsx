import { useState, useEffect, useRef } from 'react'
import { X, Sparkles } from 'lucide-react'
import Button from './Button'
import { api } from '../../api/client'

const CATEGORIES = ['Food', 'Rent', 'Travel', 'Shopping', 'Healthcare', 'Entertainment', 'Bills', 'Education', 'Income', 'Other']

export default function TransactionModal({ open, onClose, onSave, initial }) {
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [merchant, setMerchant] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [aiSuggestion, setAiSuggestion] = useState(null)
  const [saving, setSaving] = useState(false)
  const debounceRef = useRef(null)

  useEffect(() => {
    if (open) {
      setType(initial?.type || 'expense')
      setAmount(initial?.amount ?? '')
      setMerchant(initial?.merchant || '')
      setDescription(initial?.description || '')
      setCategory(initial?.category || '')
      setAiSuggestion(null)
    }
  }, [open, initial])

  useEffect(() => {
    if (type !== 'expense' || category || (!merchant && !description)) {
      setAiSuggestion(null)
      return
    }
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.categorizePreview(merchant, description)
        if (res.data.is_confident) setAiSuggestion(res.data)
      } catch {
        // silent - categorization preview is best-effort
      }
    }, 400)
    return () => clearTimeout(debounceRef.current)
  }, [merchant, description, category, type])

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        type,
        amount: parseFloat(amount),
        merchant: merchant || null,
        description: description || null,
        category: category || null,
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-card shadow-paper-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 ledger-rule">
          <h3 className="font-display text-lg text-ink-900">
            {initial ? 'Edit transaction' : 'Add transaction'}
          </h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-ledger-100" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex rounded-md border border-ledger-300 p-1 bg-ledger-50">
            {['expense', 'income'].map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 py-1.5 rounded text-sm font-medium capitalize transition-colors ${
                  type === t ? 'bg-white shadow-sm text-ink-900' : 'text-slate-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Amount</label>
            <input
              type="number" step="0.01" min="0" required value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm font-nums focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Merchant</label>
            <input
              value={merchant} onChange={(e) => setMerchant(e.target.value)}
              className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none"
              placeholder="e.g. Starbucks"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description (optional)</label>
            <input
              value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none"
              placeholder="Notes about this transaction"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
            <select
              value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-md border border-ledger-300 px-3.5 py-2.5 text-sm focus:border-brass-500 focus:ring-1 focus:ring-brass-500 outline-none bg-white"
            >
              <option value="">Let AI categorize it</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {aiSuggestion && !category && (
              <button
                type="button"
                onClick={() => setCategory(aiSuggestion.category)}
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-sage-700 bg-sage-500/10 rounded-full px-2.5 py-1 hover:bg-sage-500/20"
              >
                <Sparkles size={12} />
                AI suggests <strong>{aiSuggestion.category}</strong> ({Math.round(aiSuggestion.confidence * 100)}% confident) — tap to use
              </button>
            )}
          </div>

          <Button type="submit" disabled={saving} className="w-full mt-2">
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Add transaction'}
          </Button>
        </form>
      </div>
    </div>
  )
}
