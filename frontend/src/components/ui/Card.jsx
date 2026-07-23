export default function Card({ children, className = '', title, eyebrow, action, padded = true }) {
  return (
    <div className={`ledger-card ${className}`}>
      {(title || eyebrow || action) && (
        <div className="flex items-start justify-between px-5 pt-4 pb-3 ledger-rule">
          <div>
            {eyebrow && <div className="text-[11px] font-semibold tracking-wide uppercase text-sage-600 mb-0.5">{eyebrow}</div>}
            {title && <h3 className="font-display text-lg text-ink-900">{title}</h3>}
          </div>
          {action}
        </div>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </div>
  )
}
