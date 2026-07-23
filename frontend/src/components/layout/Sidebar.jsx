import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Receipt, PiggyBank, TrendingUp, ShieldAlert,
  MessageCircleQuestion, Gauge, Landmark, Target, FileText, Settings, LogOut,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: Receipt },
  { to: '/budget', label: 'Budget Planner', icon: PiggyBank },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/predictions', label: 'Predictions', icon: TrendingUp },
  { to: '/fraud-alerts', label: 'Fraud Alerts', icon: ShieldAlert },
  { to: '/chatbot', label: 'AI Advisor Chat', icon: MessageCircleQuestion },
  { to: '/credit-health', label: 'Credit Health', icon: Gauge },
  { to: '/investments', label: 'Investment Education', icon: Landmark },
  { to: '/reports', label: 'Reports', icon: FileText },
]

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-[248px] bg-ink-900 text-white flex flex-col z-40 transition-transform duration-200
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="px-5 pt-6 pb-5 flex items-center gap-2.5 border-b border-white/10">
          <div className="w-8 h-8 rounded-md bg-brass-500 flex items-center justify-center font-display font-semibold text-ink-900">
            F
          </div>
          <div>
            <div className="font-display text-[17px] leading-tight">FinGenius</div>
            <div className="text-[10px] uppercase tracking-wider text-white/50">AI Financial Advisor</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                  isActive
                    ? 'bg-white/10 text-white font-medium'
                    : 'text-white/65 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon size={17} strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-0.5">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm ${
                isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <Settings size={17} strokeWidth={1.75} />
            Settings
          </NavLink>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-white/65 hover:text-white hover:bg-white/5"
          >
            <LogOut size={17} strokeWidth={1.75} />
            Log out
          </button>
          <div className="flex items-center gap-2.5 px-3 pt-3 mt-1 border-t border-white/10">
            <div className="w-8 h-8 rounded-full bg-brass-500/20 border border-brass-500/40 flex items-center justify-center text-xs font-semibold text-brass-400">
              {user?.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium truncate">{user?.full_name}</div>
              <div className="text-[11px] text-white/40 truncate">{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
