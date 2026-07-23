export default function StatCard({ label, value, sublabel, tone = 'ink', trend }) {
  const toneColor = {
    ink: 'text-ink-900',
    sage: 'text-sage-700',
    rust: 'text-rust-500',
    brass: 'text-brass-600',
  }[tone]

  return (
    <div className="ledger-card p-5">
      <div className="text-[11px] font-semibold tracking-wide uppercase text-slate-500 mb-2">{label}</div>
      <div className={`font-nums text-2xl md:text-3xl font-semibold ${toneColor}`}>{value}</div>
      <div className="flex items-center gap-2 mt-1.5">
        {sublabel && <span className="text-xs text-slate-500">{sublabel}</span>}
        {trend && (
          <span className={`text-xs font-medium ${trend.direction === 'up' ? 'text-sage-600' : trend.direction === 'down' ? 'text-rust-500' : 'text-slate-500'}`}>
            {trend.direction === 'up' ? '\u2191' : trend.direction === 'down' ? '\u2193' : '\u2192'} {trend.label}
          </span>
        )}
      </div>
    </div>
  )
}
