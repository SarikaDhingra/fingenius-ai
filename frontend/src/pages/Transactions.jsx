import { useEffect, useState, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, Upload, Receipt, Filter } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import LedgerTable from '../components/ui/LedgerTable'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import TransactionModal from '../components/ui/TransactionModal'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const CATEGORIES = ['Food', 'Rent', 'Travel', 'Shopping', 'Healthcare', 'Entertainment', 'Bills', 'Education', 'Income', 'Other']

export default function Transactions() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [uploadMsg, setUploadMsg] = useState(null)
  const fileRef = useRef(null)

  const load = useCallback(async (category) => {
    const res = await api.listTransactions(category ? { category } : {})
    setTransactions(res.data)
  }, [])

  useEffect(() => {
    setLoading(true)
    load(categoryFilter).finally(() => setLoading(false))
  }, [load, categoryFilter])

  const handleSave = async (data) => {
    if (editing) {
      await api.updateTransaction(editing.id, data)
    } else {
      await api.createTransaction(data)
    }
    setEditing(null)
    await load(categoryFilter)
  }

  const handleDelete = async (t) => {
    if (!confirm(`Delete this ${t.type} of ${t.amount}?`)) return
    await api.deleteTransaction(t.id)
    await load(categoryFilter)
  }

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadMsg('Uploading and categorizing…')
    try {
      const res = await api.uploadCsv(file)
      setUploadMsg(`Imported ${res.data.imported} transactions (${res.data.flagged_for_review} flagged for review, ${res.data.skipped} skipped).`)
      await load(categoryFilter)
    } catch (err) {
      setUploadMsg(err.response?.data?.detail || 'Upload failed. Check your CSV format.')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
      setTimeout(() => setUploadMsg(null), 6000)
    }
  }

  return (
    <>
      <Topbar
        title="Transactions"
        subtitle="Every income and expense, categorized automatically."
        onMenuClick={openSidebar}
        action={
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" id="csv-upload" />
            <Button variant="outline" as="label" htmlFor="csv-upload" className="cursor-pointer">
              <Upload size={16} /> Upload CSV
            </Button>
            <Button onClick={() => { setEditing(null); setModalOpen(true) }}>
              <Plus size={16} /> Add
            </Button>
          </div>
        }
      />

      <main className="p-5 lg:p-8 max-w-7xl mx-auto space-y-4">
        {uploadMsg && (
          <div className="text-sm bg-sage-500/10 text-sage-700 border border-sage-500/20 rounded-md px-4 py-2.5">
            {uploadMsg}
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">
            <Filter size={13} /> Filter
          </span>
          <button
            onClick={() => setCategoryFilter('')}
            className={`text-xs px-2.5 py-1 rounded-full border ${!categoryFilter ? 'bg-ink-900 text-white border-ink-900' : 'border-ledger-300 text-slate-600'}`}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`text-xs px-2.5 py-1 rounded-full border ${categoryFilter === c ? 'bg-ink-900 text-white border-ink-900' : 'border-ledger-300 text-slate-600'}`}
            >
              {c}
            </button>
          ))}
        </div>

        <Card padded={false}>
          <div className="px-5 pt-4 pb-2">
            {!loading && (
              <Badge variant="sage">{transactions.length} transaction{transactions.length !== 1 ? 's' : ''}</Badge>
            )}
          </div>
          <div className="px-5 pb-5">
            {loading ? (
              <div className="py-12 text-center text-sm text-slate-400">Loading…</div>
            ) : transactions.length ? (
              <LedgerTable
                transactions={transactions}
                currency={user?.currency}
                onEdit={(t) => { setEditing(t); setModalOpen(true) }}
                onDelete={handleDelete}
              />
            ) : (
              <EmptyState
                icon={Receipt}
                title="No transactions found"
                description="Add one manually, or upload a bank statement CSV to import a batch at once."
                action={<Button onClick={() => setModalOpen(true)}>Add transaction</Button>}
              />
            )}
          </div>
        </Card>
      </main>

      <TransactionModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSave={handleSave}
        initial={editing}
      />
    </>
  )
}
