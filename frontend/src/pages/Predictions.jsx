import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { TrendingUp, TrendingDown, Minus, Lightbulb, Sparkles } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../lib/format'
import Plot from 'react-plotly.js'

const TREND_META = {
  up: { icon: TrendingUp, color: 'text-rust-500', label: 'Trending up' },
  down: { icon: TrendingDown, color: 'text-sage-600', label: 'Trending down' },
  flat: { icon: Minus, color: 'text-slate-500', label: 'Steady' },
}

export default function Predictions() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [forecast, setForecast] = useState(null)
  const [advisor, setAdvisor] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.predictSpending(30), api.savingsAdvisor()])
      .then(([f, a]) => {
        setForecast(f.data)
        setAdvisor(a.data)
      })
      .finally(() => setLoading(false))
  }, [])

  const trendMeta = TREND_META[forecast?.trend] || TREND_META.flat
  const TrendIcon = trendMeta.icon

  return (
    <>
      <Topbar
        title="Spending Predictions"
        subtitle="AI forecasts for the next 30 days, plus where to find real savings."
        onMenuClick={openSidebar}
      />

      <main className="p-5 lg:p-8 max-w-7xl mx-auto space-y-5">
        {loading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Crunching your spending history…</div>
        ) : forecast?.engine === 'insufficient_data' ? (
          <Card>
            <EmptyState
              icon={TrendingUp}
              title="Not enough history yet"
              description={forecast.message}
            />
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Predicted next 30 days</div>
                <div className="font-nums text-2xl font-semibold text-ink-900">
                  {formatCurrency(forecast.next_month_total, user?.currency)}
                </div>
              </Card>
              <Card>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Trend</div>
                <div className={`flex items-center gap-2 text-lg font-semibold ${trendMeta.color}`}>
                  <TrendIcon size={20} /> {trendMeta.label}
                </div>
              </Card>
              <Card>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Forecast engine</div>
                <Badge variant="sage">{forecast.engine === 'prophet' ? 'Prophet (time-series)' : 'Statistical trend model'}</Badge>
              </Card>
            </div>

            <Card title="30-day forecast" eyebrow="Projected daily spend">
              <Plot
                data={[{
                  x: forecast.forecast.map((f) => f.date),
                  y: forecast.forecast.map((f) => f.amount),
                  type: 'scatter',
                  mode: 'lines',
                  fill: 'tozeroy',
                  fillcolor: 'rgba(185,138,62,0.10)',
                  line: { color: '#B98A3E', width: 2.5, shape: 'spline' },
                }]}
                layout={{
                  autosize: true, height: 280,
                  margin: { l: 48, r: 16, t: 8, b: 40 },
                  font: { family: 'IBM Plex Mono', size: 10, color: '#5B6B66' },
                  paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
                  xaxis: { showgrid: false }, yaxis: { gridcolor: '#E4EEE1', zeroline: false },
                }}
                config={{ displayModeBar: false, responsive: true }}
                style={{ width: '100%' }}
                useResizeHandler
              />
            </Card>

            <Card title="AI Savings Advisor" eyebrow={`Potential monthly savings: ${formatCurrency(advisor?.potential_monthly_savings || 0, user?.currency)}`}>
              {advisor?.suggestions?.length ? (
                <div className="space-y-3">
                  {advisor.suggestions.map((s, i) => (
                    <div key={i} className="flex gap-3 p-4 rounded-md bg-ledger-50 border border-ledger-200">
                      <div className="w-8 h-8 rounded-full bg-brass-500/15 text-brass-600 flex items-center justify-center shrink-0">
                        <Lightbulb size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="font-semibold text-sm text-ink-900">{s.title}</div>
                          <Badge variant="brass">
                            <Sparkles size={11} /> Save ~{formatCurrency(s.potential_monthly_saving, user?.currency)}/mo
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">{s.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState icon={Lightbulb} title="No suggestions yet" description="Add more expense history for personalized savings tips." />
              )}
            </Card>
          </>
        )}
      </main>
    </>
  )
}
