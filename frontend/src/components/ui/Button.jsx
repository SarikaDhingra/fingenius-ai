const VARIANTS = {
  primary: 'bg-ink-900 text-white hover:bg-ink-800',
  brass: 'bg-brass-500 text-white hover:bg-brass-600',
  outline: 'bg-transparent text-ink-900 border border-ledger-300 hover:bg-ledger-100',
  ghost: 'bg-transparent text-slate-600 hover:bg-ledger-100',
  danger: 'bg-rust-500 text-white hover:bg-rust-600',
}

export default function Button({ children, variant = 'primary', className = '', as: As = 'button', ...props }) {
  return (
    <As
      className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </As>
  )
}
