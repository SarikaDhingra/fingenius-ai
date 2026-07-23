import { Menu } from 'lucide-react'

export default function Topbar({ title, subtitle, onMenuClick, action }) {
  return (
    <header className="sticky top-0 z-20 bg-ledger-50/90 backdrop-blur border-b border-ledger-200 px-5 lg:px-8 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-1.5 rounded-md hover:bg-ledger-100 text-ink-900"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="font-display text-xl md:text-2xl text-ink-900 leading-tight">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </header>
  )
}
