import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Info } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import GaugeChart from '../components/ui/GaugeChart'
import EmptyState from '../components/ui/EmptyState'
import { api } from '../api/client'

export default function CreditHealth() {
  const { openSidebar } = useOutletContext()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.creditHealthEstimate().then((res) => setData(res.data)).finally(() => setLoading(false))
  }, [])

  const scoreStatus = data?.score >= 75 ? 'on_track' : data?.score >= 50 ? 'warning' : 'over_budget'

  return (
    <>
      <Topbar title="Financial Health Dashboard" subtitle="An explainable estimate of financial habits from your own data." onMenuClick={openSidebar} />

      <main className="p-5 lg:p-8 max-w-5xl mx-auto space-y-5">
        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading…</div>
        ) : data?.score === null ? (
          <Card><EmptyState icon={Info} title="Not enough data yet" description={data.message} /></Card>
        ) : (
          <>
            <div className="flex items-start gap-2 text-xs text-slate-500 bg-ledger-100/70 border border-ledger-200 rounded-md px-4 py-3">
              <Info size={14} className="mt-0.5 shrink-0" />
              {data.disclaimer}
            </div>

            <Card>
              <div className="flex flex-col items-center py-4">
                <GaugeChart percent={data.score} status={scoreStatus} size={220} label="Financial Health Score" sublabel="Out of 100" />
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.factors.map((f) => (
                <Card key={f.name}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-sm text-ink-900">{f.name}</div>
                    <div className="font-nums text-sm font-semibold text-brass-600">{f.score}/100</div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-ledger-100 overflow-hidden mb-3">
                    <div className="h-full bg-brass-500 rounded-full" style={{ width: `${f.score}%` }} />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{f.explanation}</p>
                  <div className="text-[10px] text-slate-400 mt-2 uppercase tracking-wide">Weight: {Math.round(f.weight * 100)}%</div>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  )
}
