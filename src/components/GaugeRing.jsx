import React from 'react'

// A ledger-style burn gauge: an arc that fills as calories are logged.
// Under target => gradient amber/orange. At/near target => gradient emerald/teal.
// Over target => gradient rose/red warning.
export default function GaugeRing({ consumed = 0, target = 2000, size = 220 }) {
  const stroke = 14
  const r = (size - stroke - 8) / 2 // Leave some padding for the glow filter
  const c = r * 2 * Math.PI
  const pct = target ? Math.min(consumed / target, 1.15) : 0
  const arcPct = Math.min(pct, 1)
  const offset = c - arcPct * c

  const remaining = target - consumed
  let state = 'under'
  if (consumed >= target * 0.85 && consumed <= target * 1.02) state = 'ontrack'
  if (consumed > target * 1.02) state = 'over'

  const strokeGradients = {
    under: 'url(#amberGradient)',
    ontrack: 'url(#emeraldGradient)',
    over: 'url(#roseGradient)'
  }

  const fillColors = {
    under: '#F2A93B',
    ontrack: '#10B981',
    over: '#F43F5E'
  }

  const ringStroke = strokeGradients[state]
  const badgeColor = fillColors[state]

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          {/* Gradients */}
          <linearGradient id="amberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F8C57A" />
            <stop offset="100%" stopColor="#E08E23" />
          </linearGradient>
          <linearGradient id="emeraldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A9D8C4" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="roseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>

          {/* Glow Filter */}
          <filter id="ringGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Background track circle */}
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#1A1E24" strokeWidth={stroke} fill="none" opacity={0.6} />

        {/* Active progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={ringStroke}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          filter="url(#ringGlow)"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.4s ease' }}
        />
        {pct > 1 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="#F43F5E"
            strokeWidth={2}
            fill="none"
            strokeDasharray={c}
            strokeDashoffset={c - Math.min(pct - 1, 0.15) * c}
            opacity={0.6}
            style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        )}
      </svg>
      
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span className="font-mono text-4xl font-extrabold tracking-tight tabular-nums text-paper-100 drop-shadow-md">
          {Math.round(consumed)}
        </span>
        <span className="text-paper-500 text-[10px] uppercase tracking-widest font-semibold mt-0.5">
          of {Math.round(target)} kcal
        </span>
        <span
          className="mt-3.5 text-xs font-semibold px-3 py-1 rounded-full shadow-sm transition-all duration-300"
          style={{ color: badgeColor, backgroundColor: `${badgeColor}15`, border: `1px solid ${badgeColor}25` }}
        >
          {remaining >= 0 ? `${Math.round(remaining)} kcal left` : `${Math.round(-remaining)} kcal over`}
        </span>
      </div>
    </div>
  )
}
