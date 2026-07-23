import { Pencil, Trash2, Sparkles, AlertTriangle } from 'lucide-react'
import { formatCurrency, CATEGORY_COLORS } from '../../lib/format'

export default function LedgerTable({ transactions, currency = 'INR', onEdit, onDelete }) {
  if (!transactions?.length) return null

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="ledger-rule text-left text-[11px] uppercase tracking-wide text-slate-500">
            <th className="py-2.5 pr-3 font-semibold">Date</th>
            <th className="py-2.5 pr-3 font-semibold">Merchant / Description</th>
            <th className="py-2.5 pr-3 font-semibold">Category</th>
            <th className="py-2.5 pr-3 font-semibold text-right">Amount</th>
            <th className="py-2.5 pl-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id} className="ledger-rule group hover:bg-ledger-50/70">
              <td className="py-3 pr-3 whitespace-nowrap text-slate-500 font-nums text-xs">
                {new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </td>
              <td className="py-3 pr-3">
                <div className="font-medium text-ink-900">{t.merchant || t.description || 'Transaction'}</div>
                {t.is_flagged && (
                  <div className="flex items-center gap-1 text-[11px] text-rust-500 mt-0.5">
                    <AlertTriangle size={11} /> Flagged for review
                  </div>
                )}
              </td>
              <td className="py-3 pr-3">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: `${CATEGORY_COLORS[t.category] || '#9AA8A2'}1A`,
                    color: CATEGORY_COLORS[t.category] || '#5B6B66',
                  }}
                >
                  {t.category_source === 'ai' && <Sparkles size={11} />}
                  {t.category || 'Uncategorized'}
                </span>
              </td>
              <td className={`py-3 pr-3 text-right font-nums font-semibold ${t.type === 'income' ? 'text-sage-600' : 'text-ink-900'}`}>
                {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, currency)}
              </td>
              <td className="py-3 pl-3">
                <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEdit?.(t)}
                    className="p-1.5 rounded hover:bg-ledger-100 text-slate-500"
                    aria-label="Edit transaction"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => onDelete?.(t)}
                    className="p-1.5 rounded hover:bg-rust-500/10 text-slate-500 hover:text-rust-500"
                    aria-label="Delete transaction"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
