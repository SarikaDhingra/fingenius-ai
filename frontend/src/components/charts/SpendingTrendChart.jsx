import Plot from 'react-plotly.js'

export default function SpendingTrendChart({ data = [], forecast = [] }) {
  const months = data.map((d) => d.month)
  const income = data.map((d) => d.income)
  const expense = data.map((d) => d.expense)

  const traces = [
    {
      x: months,
      y: income,
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Income',
      line: { color: '#3F6E5E', width: 2.5, shape: 'spline' },
      marker: { size: 6, color: '#3F6E5E' },
    },
    {
      x: months,
      y: expense,
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Expenses',
      line: { color: '#B0492F', width: 2.5, shape: 'spline' },
      marker: { size: 6, color: '#B0492F' },
      fill: 'tozeroy',
      fillcolor: 'rgba(176,73,47,0.06)',
    },
  ]

  if (forecast.length) {
    traces.push({
      x: forecast.map((f) => f.date),
      y: forecast.map((f) => f.amount),
      type: 'scatter',
      mode: 'lines',
      name: 'Forecast',
      line: { color: '#B98A3E', width: 2, dash: 'dot' },
    })
  }

  return (
    <Plot
      data={traces}
      layout={{
        autosize: true,
        height: 300,
        margin: { l: 48, r: 16, t: 8, b: 36 },
        legend: { orientation: 'h', y: -0.22, font: { family: 'IBM Plex Sans', size: 11, color: '#5B6B66' } },
        font: { family: 'IBM Plex Mono', size: 11, color: '#5B6B66' },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        xaxis: { showgrid: false, tickfont: { size: 10 } },
        yaxis: { gridcolor: '#E4EEE1', zeroline: false, tickfont: { size: 10 } },
        hovermode: 'x unified',
      }}
      config={{ displayModeBar: false, responsive: true }}
      style={{ width: '100%' }}
      useResizeHandler
    />
  )
}
