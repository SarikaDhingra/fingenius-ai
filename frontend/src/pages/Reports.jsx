import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { FileDown, FileText } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import client from '../api/client'

function lastNMonths(n) {
  const out = []
  const d = new Date()
  for (let i = 0; i < n; i++) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    out.push({ key, label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) })
    d.setMonth(d.getMonth() - 1)
  }
  return out
}

export default function Reports() {
  const { openSidebar } = useOutletContext()
  const months = lastNMonths(6)
  const [downloading, setDownloading] = useState(null)

  const handleDownload = async (month) => {
    setDownloading(month)
    try {
      const res = await client.get('/reports/monthly-pdf', {
        params: { month },
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `FinGenius_Report_${month}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } finally {
      setDownloading(null)
    }
  }

  return (
    <>
      <Topbar title="Reports" subtitle="Downloadable monthly summaries with spending, budgets, and AI insights." onMenuClick={openSidebar} />

      <main className="p-5 lg:p-8 max-w-4xl mx-auto">
        <Card padded={false}>
          {months.map((m, i) => (
            <div
              key={m.key}
              className={`flex items-center justify-between px-5 py-4 ${i !== months.length - 1 ? 'ledger-rule' : ''}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-sage-500/10 text-sage-600 flex items-center justify-center">
                  <FileText size={16} />
                </div>
                <div>
                  <div className="font-medium text-sm text-ink-900">Monthly Financial Report</div>
                  <div className="text-xs text-slate-500">{m.label}</div>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => handleDownload(m.key)}
                disabled={downloading === m.key}
              >
                <FileDown size={15} /> {downloading === m.key ? 'Generating…' : 'Download PDF'}
              </Button>
            </div>
          ))}
        </Card>
      </main>
    </>
  )
}
