export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex bg-ledger-50">
      <div className="hidden lg:flex lg:w-[46%] bg-ink-900 text-white relative overflow-hidden flex-col justify-between p-12">
        <BackgroundGauges />
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-brass-500 flex items-center justify-center font-display font-semibold text-ink-900">F</div>
          <span className="font-display text-lg">FinGenius AI</span>
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-[13px] uppercase tracking-[0.18em] text-brass-400 font-semibold mb-4">
            The ledger that thinks
          </p>
          <h1 className="font-display text-[2.6rem] leading-[1.08] mb-5">
            Every rupee,<br />accounted for<br />and understood.
          </h1>
          <p className="text-white/60 text-[15px] leading-relaxed">
            Automatic categorization, spend forecasting, and anomaly detection —
            reading your finances the way an analyst would, at the speed of a
            conversation.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-8 text-white/40 text-xs">
          <span>Decision-support tool</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>Not licensed financial advice</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </div>
    </div>
  )
}

function BackgroundGauges() {
  return (
    <svg
      className="absolute -right-24 -bottom-24 opacity-[0.08] z-0"
      width="520"
      height="520"
      viewBox="0 0 520 520"
    >
      <circle cx="260" cy="260" r="240" fill="none" stroke="#B98A3E" strokeWidth="1" />
      <circle cx="260" cy="260" r="190" fill="none" stroke="#B98A3E" strokeWidth="1" />
      <circle cx="260" cy="260" r="140" fill="none" stroke="#B98A3E" strokeWidth="1" />
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i / 24) * 2 * Math.PI
        const x1 = 260 + 240 * Math.cos(angle)
        const y1 = 260 + 240 * Math.sin(angle)
        const x2 = 260 + 225 * Math.cos(angle)
        const y2 = 260 + 225 * Math.sin(angle)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B98A3E" strokeWidth="1.5" />
      })}
    </svg>
  )
}
