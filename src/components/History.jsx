import React, { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, Cell, ReferenceLine } from 'recharts'
import { uid, todayISO } from '../lib/storage.js'
import { round } from '../lib/calc.js'

function fmtDate(iso) {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function CustomTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card border border-ink-800/80 rounded-xl px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      <div className="text-paper-500 font-semibold mb-1">{fmtDate(label)}</div>
      <div className="text-paper-100 font-mono font-bold flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-ember-400"></span>
        <span>{payload[0].value} {unit}</span>
      </div>
    </div>
  )
}

export default function History({ weights, entries, target, onAddWeight }) {
  const [wDate, setWDate] = useState(todayISO())
  const [wVal, setWVal] = useState('')

  const weightData = useMemo(
    () =>
      [...weights]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((w) => ({ date: w.date, weight: w.value })),
    [weights]
  )

  const dailyTotals = useMemo(() => {
    const map = {}
    entries.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + (e.calories || 0)
    })
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([date, total]) => ({ date, total: round(total) }))
  }, [entries])

  const submitWeight = (e) => {
    e.preventDefault()
    if (!wVal) return
    onAddWeight({ id: uid(), date: wDate, value: parseFloat(wVal) })
    setWVal('')
  }

  const inputCls =
    'w-full bg-[#14171C]/80 border border-ink-700/60 rounded-xl px-4 py-3 text-paper-100 placeholder-paper-500 focus:border-ember-400 focus:bg-[#1A1E24] focus:ring-1 focus:ring-ember-400/20 outline-none transition-all duration-200'

  return (
    <div className="max-w-md mx-auto pb-6 space-y-6">
      <h1 className="font-display text-2xl font-semibold">Progress</h1>

      {/* Weight Trend Card */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft border border-ink-800/40">
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold mb-4">Weight Trend</div>
        
        {weightData.length >= 2 ? (
          <div className="h-48 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtDate} stroke="#4B525C" fontSize={10} tickLine={false} axisLine={false} dy={8} />
                <YAxis stroke="#4B525C" fontSize={10} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} dx={-4} />
                <Tooltip content={<CustomTooltip unit="kg" />} />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#F2A93B"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#F2A93B', stroke: '#0B0D10', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#F2A93B', stroke: '#F3F1EC', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="text-center py-8">
            <span className="text-2xl mb-1.5 block opacity-50">⚖</span>
            <p className="text-sm text-paper-500 font-medium">Add at least two weigh-ins to plot your weight trend.</p>
          </div>
        )}

        <form onSubmit={submitWeight} className="flex gap-2.5 pt-2">
          <input type="date" value={wDate} max={todayISO()} onChange={(e) => setWDate(e.target.value)} className={inputCls} />
          <input type="number" step="0.1" placeholder="kg" value={wVal} onChange={(e) => setWVal(e.target.value)} className={inputCls} required />
          <button type="submit" className="shrink-0 btn-premium bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-ink-950 font-bold rounded-xl px-5 transition-all">
            Add
          </button>
        </form>
      </div>

      {/* Calories vs Target Card */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft border border-ink-800/40">
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold mb-4">Last 14 days vs target</div>
        
        {dailyTotals.length ? (
          <div className="h-48 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTotals} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtDate} stroke="#4B525C" fontSize={10} tickLine={false} axisLine={false} dy={8} />
                <YAxis stroke="#4B525C" fontSize={10} tickLine={false} axisLine={false} dx={-4} />
                <Tooltip content={<CustomTooltip unit="kcal" />} />
                {target && <ReferenceLine y={target} stroke="#10B981" strokeWidth={1.5} strokeDasharray="5 5" />}
                <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={28}>
                  {dailyTotals.map((d, i) => (
                    <Cell key={i} fill={target && d.total > target ? '#F43F5E' : '#10B981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="text-center py-8">
            <span className="text-2xl mb-1.5 block opacity-50">📊</span>
            <p className="text-sm text-paper-500 font-medium">Log a few meals to see your daily calorie chart.</p>
          </div>
        )}
        
        <div className="flex items-center gap-4 text-xs font-semibold text-paper-500 mt-2 border-t border-ink-800/40 pt-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#10B981]" />
            <span>Deficit Met</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#F43F5E]" />
            <span>Target Overshot</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-0 border-t-2 border-dashed border-[#10B981]" />
            <span>Target Line</span>
          </div>
        </div>
      </div>
    </div>
  )
}
