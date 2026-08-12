import React, { useState } from 'react'
import GaugeRing from './GaugeRing.jsx'
import { calcBMI, bmiCategory, calcBMR, calcTDEE, calcTarget, calcAge, calcStreak, round } from '../lib/calc.js'
import { todayISO } from '../lib/storage.js'

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Other']

function StatCard({ label, value, unit, sub, colorClass = "text-paper-100" }) {
  return (
    <div className="glass-card glass-card-hover rounded-2xl px-4 py-4 shadow-soft">
      <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold">{label}</div>
      <div className="mt-2.5 flex items-baseline gap-1">
        <span className={`font-mono text-2xl font-bold tracking-tight ${colorClass}`}>{value}</span>
        {unit && <span className="text-paper-500 text-xs font-medium ml-0.5">{unit}</span>}
      </div>
      {sub && <div className="text-[11px] text-paper-500 mt-1 font-medium">{sub}</div>}
    </div>
  )
}

export default function Dashboard({ profile, entries, onDeleteEntry }) {
  const today = todayISO()
  const [selectedDate, setSelectedDate] = useState(today)

  const age = calcAge(profile.dob)
  const bmi = calcBMI(profile.weightKg, profile.heightCm)
  const cat = bmiCategory(bmi)
  const bmr = calcBMR({ weightKg: profile.weightKg, heightCm: profile.heightCm, age, gender: profile.gender })
  const tdee = calcTDEE(bmr, profile.activity)
  const target = calcTarget(tdee, profile.deficit)

  const dateEntries = entries.filter((e) => e.date === selectedDate)
  const consumed = dateEntries.reduce((s, e) => s + (e.calories || 0), 0)
  const protein = dateEntries.reduce((s, e) => s + (e.protein_g || 0), 0)
  const carbs = dateEntries.reduce((s, e) => s + (e.carbs_g || 0), 0)
  const fat = dateEntries.reduce((s, e) => s + (e.fat_g || 0), 0)

  const deficitMet = consumed <= target
  const streak = calcStreak(entries, target, today)

  // Total macro grams for percentage calculations
  const totalGrams = protein + carbs + fat
  const pPct = totalGrams ? (protein / totalGrams) * 100 : 0
  const cPct = totalGrams ? (carbs / totalGrams) * 100 : 0
  const fPct = totalGrams ? (fat / totalGrams) * 100 : 0

  // Date Navigation handlers
  const adjustDate = (days) => {
    const d = new Date(selectedDate + 'T00:00:00')
    d.setDate(d.getDate() + days)
    const off = d.getTimezoneOffset()
    const local = new Date(d.getTime() - off * 60000)
    setSelectedDate(local.toISOString().slice(0, 10))
  }

  const getFormattedDate = () => {
    if (selectedDate === today) return 'Today'
    const d = new Date(selectedDate + 'T00:00:00')
    const t = new Date(today + 'T00:00:00')
    const diffTime = t - d
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))
    if (diffDays === 1) return 'Yesterday'
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  }

  // Collapsible category grouping
  const grouped = MEALS.reduce((acc, m) => {
    acc[m] = dateEntries.filter((e) => e.meal === m)
    return acc
  }, {})

  const categoryCalories = MEALS.reduce((acc, m) => {
    acc[m] = grouped[m].reduce((sum, e) => sum + (e.calories || 0), 0)
    return acc
  }, {})

  const [expandedMeals, setExpandedMeals] = useState({
    Breakfast: true,
    Lunch: true,
    Dinner: true,
    Snack: true,
    Other: true
  })

  const toggleMeal = (m) => setExpandedMeals((prev) => ({ ...prev, [m]: !prev[m] }))

  return (
    <div className="max-w-md mx-auto pb-6 space-y-6">
      
      {/* Date Navigation Header */}
      <div className="flex items-center justify-between max-w-xs mx-auto bg-ink-900/50 border border-ink-800/40 rounded-2xl px-2 py-1.5 backdrop-blur-md shadow-sm">
        <button onClick={() => adjustDate(-1)} className="p-2.5 text-paper-400 hover:text-paper-100 transition-colors active:scale-95">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>
        <div className="text-center select-none">
          <div className="text-xs text-paper-200 font-bold uppercase tracking-wider">
            {getFormattedDate()}
          </div>
          <div className="text-[10px] text-paper-500 font-mono mt-0.5 font-semibold">{selectedDate}</div>
        </div>
        <button
          onClick={() => adjustDate(1)}
          disabled={selectedDate >= today}
          className="p-2.5 text-paper-400 hover:text-paper-100 disabled:opacity-20 disabled:cursor-not-allowed transition-colors active:scale-95"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      <div className="text-center">
        <h1 className="font-display text-3xl font-bold bg-gradient-to-r from-paper-100 via-paper-100 to-ember-300 bg-clip-text text-transparent">
          Hey {profile.name?.split(' ')[0] || 'there'} 👋
        </h1>
      </div>

      {streak > 0 && selectedDate === today && (
        <div className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-ember-500/20 rounded-full px-4.5 py-2 w-fit mx-auto shadow-sm backdrop-blur-sm animate-pulse">
          <span className="text-base">🔥</span>
          <span className="text-sm font-semibold text-ember-400">
            {streak} day{streak === 1 ? '' : 's'} streak
          </span>
        </div>
      )}

      <div className="flex justify-center py-2 relative">
        <div className="glow-bg absolute top-[20%] left-[25%] w-[180px] h-[180px] bg-ember-500/10 blur-[80px]"></div>
        <GaugeRing consumed={consumed} target={target} />
      </div>

      <div
        className={`rounded-2xl px-5 py-3.5 text-sm text-center font-medium border shadow-sm backdrop-blur-md transition-all duration-300 ${
          deficitMet
            ? 'bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border-emerald-500/25 text-emerald-400'
            : 'bg-gradient-to-r from-rose-500/10 to-red-500/10 border-rose-500/25 text-rose-400'
        }`}
      >
        {deficitMet ? (
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-base">✓</span>
            <span>
              {selectedDate === today 
                ? `On track — deficit of `
                : `Deficit met on this day — `}
              <strong className="font-mono text-base font-bold">{round(target - consumed)}</strong> kcal left.
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-base">⚠</span>
            <span>
              {selectedDate === today
                ? `Over target limit — `
                : `Target overshot on this day — `}
              <strong className="font-mono text-base font-bold">{round(consumed - target)}</strong> kcal over.
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="BMI" value={bmi ? round(bmi, 1) : '—'} sub={cat?.label} colorClass="text-paper-100" />
        <StatCard label="BMR" value={bmr ? round(bmr) : '—'} unit="kcal" sub="basal metabolic rate" colorClass="text-paper-100" />
        <StatCard label="TDEE" value={tdee ? round(tdee) : '—'} unit="kcal" sub="daily maintenance" colorClass="text-paper-100" />
        <StatCard label="Goal Target" value={target ? round(target) : '—'} unit="kcal" sub={`-${profile.deficit} deficit`} colorClass="text-ember-400" />
      </div>

      {/* Macros Breakdown Card */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft">
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold mb-4">Macros this day</div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-1">
            <div className="font-mono text-xl font-bold text-ember-400">{round(protein)}g</div>
            <div className="text-[11px] font-semibold text-paper-500 uppercase tracking-wide">Protein</div>
            <div className="h-1.5 w-full bg-ink-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-ember-500 rounded-full transition-all duration-500" style={{ width: `${pPct}%` }} />
            </div>
            <div className="text-[9px] text-paper-500 font-mono mt-1">{round(pPct)}%</div>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-xl font-bold text-sage-400">{round(carbs)}g</div>
            <div className="text-[11px] font-semibold text-paper-500 uppercase tracking-wide">Carbs</div>
            <div className="h-1.5 w-full bg-ink-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-sage-400 rounded-full transition-all duration-500" style={{ width: `${cPct}%` }} />
            </div>
            <div className="text-[9px] text-paper-500 font-mono mt-1">{round(cPct)}%</div>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-xl font-bold text-rust-400">{round(fat)}g</div>
            <div className="text-[11px] font-semibold text-paper-500 uppercase tracking-wide">Fat</div>
            <div className="h-1.5 w-full bg-ink-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-rust-400 rounded-full transition-all duration-500" style={{ width: `${fPct}%` }} />
            </div>
            <div className="text-[9px] text-paper-500 font-mono mt-1">{round(fPct)}%</div>
          </div>
        </div>
      </div>

      {/* Logged Items Card */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft space-y-4">
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold">Logged Entries ({dateEntries.length})</div>
        {dateEntries.length === 0 ? (
          <div className="text-center py-6">
            <span className="text-2xl mb-1.5 block opacity-60">🍽</span>
            <p className="text-sm text-paper-500 font-medium">Nothing logged for this day.</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {MEALS.map((m) => {
              if (grouped[m].length === 0) return null
              const isExpanded = expandedMeals[m]
              return (
                <div key={m} className="border border-ink-800/40 rounded-xl overflow-hidden shadow-sm backdrop-blur-sm transition-all duration-200">
                  {/* Category Header Toggle */}
                  <button
                    onClick={() => toggleMeal(m)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-ink-900/30 hover:bg-ink-800/20 transition-colors select-none"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] text-paper-500 transition-transform duration-300 ${isExpanded ? 'rotate-90' : ''}`}>▶</span>
                      <span className="text-xs uppercase tracking-wider font-bold text-paper-200">{m}</span>
                      <span className="text-[10px] text-paper-500 font-semibold font-mono">({grouped[m].length})</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-ember-400 bg-ember-500/5 px-2 py-0.5 rounded border border-ember-500/10 shadow-sm">
                      {round(categoryCalories[m])} kcal
                    </span>
                  </button>

                  {/* Logged items in this category */}
                  {isExpanded && (
                    <ul className="px-4 py-1 divide-y divide-ink-800/30 bg-[#14171C]/15 border-t border-ink-800/20">
                      {grouped[m].map((e) => (
                        <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-paper-100 truncate">{e.name}</div>
                            {e.quantity && <div className="text-[10px] text-paper-500 mt-0.5">{e.quantity}</div>}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono text-xs font-bold text-paper-300">{round(e.calories)} kcal</span>
                            <button
                              onClick={() => onDeleteEntry(e.id)}
                              className="text-paper-500 hover:text-rose-400 p-1 rounded hover:bg-rose-500/10 transition-all duration-200 active:scale-90"
                              title="Delete log"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
