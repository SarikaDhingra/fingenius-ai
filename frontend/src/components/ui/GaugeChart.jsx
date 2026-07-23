/**
 * GaugeChart - the app's signature visual motif: an analog instrument-panel
 * arc gauge (brass needle) instead of a flat progress bar, used for budget
 * usage and goal progress. Reinforces the "financial instrument panel"
 * design concept throughout the app.
 */
export default function GaugeChart({
  percent = 0,
  size = 160,
  label,
  sublabel,
  status = 'on_track', // on_track | warning | over_budget
}) {
  const clamped = Math.max(0, Math.min(percent, 130))
  const startAngle = -130
  const endAngle = 130
  const angleRange = endAngle - startAngle
  const needleAngle = startAngle + (Math.min(clamped, 100) / 100) * angleRange

  const cx = size / 2
  const cy = size / 2
  const radius = size / 2 - 18

  const trackColor = '#E4EEE1'
  const colorByStatus = {
    on_track: '#3F6E5E',
    warning: '#B98A3E',
    over_budget: '#B0492F',
  }
  const arcColor = colorByStatus[status] || colorByStatus.on_track

  const polarToCartesian = (angleDeg) => {
    const angleRad = ((angleDeg - 90) * Math.PI) / 180
    return { x: cx + radius * Math.cos(angleRad), y: cy + radius * Math.sin(angleRad) }
  }

  const describeArc = (start, end) => {
    const s = polarToCartesian(end)
    const e = polarToCartesian(start)
    const largeArc = end - start <= 180 ? 0 : 1
    return `M ${s.x} ${s.y} A ${radius} ${radius} 0 ${largeArc} 0 ${e.x} ${e.y}`
  }

  const progressEnd = startAngle + (Math.min(clamped, 100) / 100) * angleRange
  const needle = polarToCartesian(needleAngle)

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size * 0.85} viewBox={`0 0 ${size} ${size * 0.85}`}>
        <path
          d={describeArc(startAngle, endAngle)}
          fill="none"
          stroke={trackColor}
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d={describeArc(startAngle, progressEnd)}
          fill="none"
          stroke={arcColor}
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needle.x}
          y2={needle.y}
          stroke="#0E1E33"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#0E1E33" />
        <circle cx={cx} cy={cy} r="2.5" fill="#B98A3E" />

        <text
          x={cx}
          y={cy - radius * 0.35}
          textAnchor="middle"
          className="font-nums"
          fontSize="22"
          fontWeight="600"
          fill="#0E1E33"
        >
          {Math.round(percent)}%
        </text>
      </svg>
      {label && <div className="mt-1 text-sm font-semibold text-ink-900 text-center">{label}</div>}
      {sublabel && <div className="text-xs text-slate-500 text-center">{sublabel}</div>}
    </div>
  )
}
