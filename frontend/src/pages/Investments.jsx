import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Info, Landmark } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import { api } from '../api/client'

const ALLOC_COLORS = ['#B98A3E', '#3F6E5E', '#4C8873', '#7C8D87']

export default function Investments() {
  const { openSidebar } = useOutletContext()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.investmentEducation().then((res) => setData(res.data)).finally(() => setLoading(false))
  }, [])

  return (
    <>
      <Topbar title="Investment Education" subtitle="General educational information based on your stated risk tolerance." onMenuClick={openSidebar} />

      <main className="p-5 lg:p-8 max-w-5xl mx-auto space-y-5">
        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading…</div>
        ) : (
          <>
            <div className="flex items-start gap-2 text-xs text-slate-500 bg-ledger-100/70 border border-ledger-200 rounded-md px-4 py-3">
              <Info size={14} className="mt-0.5 shrink-0" />
              {data.disclaimer}
            </div>

            <Card title="Illustrative allocation" eyebrow={`Risk tolerance: ${data.risk_tolerance}`}>
              <div className="space-y-3">
                {Object.entries(data.illustrative_allocation).map(([label, pct], i) => (
                  <div key={label}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-slate-700">{label}</span>
                      <span className="font-nums font-semibold text-ink-900">{pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-ledger-100 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: ALLOC_COLORS[i % ALLOC_COLORS.length] }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-4">
                You can change your risk tolerance anytime in Settings.
              </p>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {data.vehicles.map((v) => (
                <Card key={v.name}>
                  <div className="w-9 h-9 rounded-full bg-sage-500/10 text-sage-600 flex items-center justify-center mb-3">
                    <Landmark size={16} />
                  </div>
                  <div className="font-display text-base text-ink-900 mb-1">{v.name}</div>
                  <p className="text-sm text-slate-600 mb-3">{v.summary}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="neutral">{v.typical_horizon}</Badge>
                    <Badge variant="sage">Risk: {v.risk_level}</Badge>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  )
}
