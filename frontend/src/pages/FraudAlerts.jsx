import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ShieldAlert, ShieldCheck, ScanSearch } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../lib/format'

const SEVERITY_VARIANT = { high: 'rust', medium: 'brass', low: 'neutral' }

export default function FraudAlerts() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)

  const load = async () => {
    const res = await api.listFraudAlerts()
    setAlerts(res.data)
  }

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const handleScan = async () => {
    setScanning(true)
    try {
      await api.scanFraud()
      await load()
    } finally {
      setScanning(false)
    }
  }

  return (
    <>
      <Topbar
        title="Fraud & Anomaly Alerts"
        subtitle="Unusual transactions detected against your normal spending pattern."
        onMenuClick={openSidebar}
        action={
          <Button onClick={handleScan} disabled={scanning}>
            <ScanSearch size={16} /> {scanning ? 'Scanning…' : 'Scan transactions'}
          </Button>
        }
      />

      <main className="p-5 lg:p-8 max-w-7xl mx-auto space-y-4">
        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading…</div>
        ) : alerts.length ? (
          <div className="space-y-3">
            {alerts.map((a) => (
              <Card key={a.id}>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-rust-500/10 text-rust-500 flex items-center justify-center shrink-0">
                    <ShieldAlert size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="font-semibold text-ink-900">{a.merchant || 'Transaction'}</div>
                      <Badge variant={SEVERITY_VARIANT[a.severity] || 'neutral'}>{a.severity} severity</Badge>
                    </div>
                    <div className="font-nums text-lg font-semibold text-ink-900 mt-0.5">
                      {formatCurrency(a.amount, user?.currency)}
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{a.reason}</p>
                    <div className="text-xs text-slate-400 mt-2">
                      {new Date(a.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {' \u00b7 '}Anomaly score {Math.round(a.anomaly_score * 100)}%
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              icon={ShieldCheck}
              title="No anomalies detected"
              description="Run a scan to check your recent transactions for unusual amounts, new merchants, or odd timing."
              action={<Button onClick={handleScan} disabled={scanning}>{scanning ? 'Scanning…' : 'Scan now'}</Button>}
            />
          </Card>
        )}
      </main>
    </>
  )
}
