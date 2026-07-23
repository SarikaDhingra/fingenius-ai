import { useEffect, useState, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, Wallet, TrendingDown, PiggyBank } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import StatCard from '../components/ui/StatCard'
import Card from '../components/ui/Card'
import GaugeChart from '../components/ui/GaugeChart'
import LedgerTable from '../components/ui/LedgerTable'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import TransactionModal from '../components/ui/TransactionModal'
import SpendingTrendChart from '../components/charts/SpendingTrendChart'
import CategoryBreakdownChart from '../components/charts/CategoryBreakdownChart'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../lib/format'

export default function Dashboard() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const load = useCallback(async () => {
    const res = await api.dashboardSummary()
    setSummary(res.data)
  }, [])

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [load])

  const handleSave = async (data) => {
    await api.createTransaction(data)
    await load()
  }

  const currency = summary?.currency || user?.currency || 'INR'

  const budgetStatus = summary?.budget_usage_pct >= 100 ? 'over_budget' : summary?.budget_usage_pct >= 80 ? 'warning' : 'on_track'

  return (
    <>
      <Topbar
        title={`Welcome back, ${user?.full_name?.split(' ')[0] || ''}`}
        subtitle="Here's where your money stands this month."
        onMenuClick={openSidebar}
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Add transaction
          </Button>
        }
      />

      <main className="p-5 lg:p-8 space-y-6 max-w-7xl mx-auto">
        {loading ? (
          <LoadingSkeleton />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                label="Current balance"
                value={formatCurrency(summary.current_balance, currency)}
                sublabel="All-time"
                tone="ink"
              />
              <StatCard
                label="Monthly income"
                value={formatCurrency(summary.monthly_income, currency)}
                sublabel="This month"
                tone="sage"
              />
              <StatCard
                label="Monthly expenses"
                value={formatCurrency(summary.monthly_expense, currency)}
                sublabel="This month"
                tone="rust"
              />
              <StatCard
                label="Savings this month"
                value={formatCurrency(summary.monthly_savings, currency)}
                sublabel={`${summary.savings_rate_pct}% savings rate`}
                tone="brass"
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              <Card title="Income vs. expenses" eyebrow="Last 6 months" className="xl:col-span-2">
                {summary.monthly_trend?.length ? (
                  <SpendingTrendChart data={summary.monthly_trend} />
                ) : (
                  <EmptyState icon={TrendingDown} title="Not enough history yet" description="Add a few transactions to see your trend." />
                )}
              </Card>

              <Card title="Budget usage" eyebrow="This month" className="flex flex-col items-center justify-center">
                <GaugeChart
                  percent={summary.budget_usage_pct || 0}
                  status={budgetStatus}
                  label={`${formatCurrency(summary.monthly_expense, currency)} spent`}
                  sublabel={budgetStatus === 'over_budget' ? 'Over budget' : budgetStatus === 'warning' ? 'Approaching limit' : 'On track'}
                />
              </Card>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              <Card title="Spending by category" eyebrow="This month" className="xl:col-span-1">
                {summary.category_breakdown?.length ? (
                  <CategoryBreakdownChart data={summary.category_breakdown} />
                ) : (
                  <EmptyState icon={PiggyBank} title="No expenses yet" description="Categorized spending will show up here." />
                )}
              </Card>

              <Card title="Recent transactions" eyebrow="Latest activity" className="xl:col-span-2" padded={false}>
                <div className="px-5 pb-4">
                  {summary.recent_transactions?.length ? (
                    <LedgerTable transactions={summary.recent_transactions} currency={currency} />
                  ) : (
                    <EmptyState
                      icon={Wallet}
                      title="No transactions yet"
                      description="Add your first income or expense to get started."
                      action={<Button variant="outline" onClick={() => setModalOpen(true)}>Add transaction</Button>}
                    />
                  )}
                </div>
              </Card>
            </div>
          </>
        )}
      </main>

      <TransactionModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={handleSave} />
    </>
  )
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="ledger-card p-5 h-28" />
      ))}
    </div>
  )
}
