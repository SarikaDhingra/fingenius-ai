const VARIANTS = {
  neutral: 'bg-ledger-100 text-slate-600',
  brass: 'bg-brass-500/10 text-brass-600',
  sage: 'bg-sage-500/10 text-sage-700',
  rust: 'bg-rust-500/10 text-rust-600',
}

export default function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${VARIANTS[variant]} ${className}`}>
      {children}
    </span>
  )
}
