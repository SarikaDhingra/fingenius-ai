import Plot from 'react-plotly.js'
import { CATEGORY_COLORS } from '../../lib/format'

export default function CategoryBreakdownChart({ data = [] }) {
  if (!data.length) return null

  const labels = data.map((d) => d.category)
  const values = data.map((d) => d.amount)
  const colors = labels.map((l) => CATEGORY_COLORS[l] || '#9AA8A2')

  return (
    <Plot
      data={[
        {
          type: 'pie',
          labels,
          values,
          hole: 0.62,
          marker: { colors, line: { color: '#FFFFFF', width: 2 } },
          textinfo: 'none',
          hoverinfo: 'label+percent+value',
        },
      ]}
      layout={{
        autosize: true,
        height: 260,
        margin: { l: 8, r: 8, t: 8, b: 8 },
        showlegend: true,
        legend: {
          orientation: 'v',
          x: 1,
          y: 0.5,
          font: { family: 'IBM Plex Sans', size: 11, color: '#43524D' },
        },
        font: { family: 'IBM Plex Mono', size: 11 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
      }}
      config={{ displayModeBar: false, responsive: true }}
      style={{ width: '100%' }}
      useResizeHandler
    />
  )
}
