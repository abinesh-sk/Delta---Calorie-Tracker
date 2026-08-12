import React from 'react'
import GaugeRing from './GaugeRing.jsx'
import { calcBMI, bmiCategory, calcBMR, calcTDEE, calcTarget, calcAge, calcStreak, round } from '../lib/calc.js'
import { todayISO } from '../lib/storage.js'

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

export default function Dashboard({ profile, entries }) {
  const age = calcAge(profile.dob)
  const bmi = calcBMI(profile.weightKg, profile.heightCm)
  const cat = bmiCategory(bmi)
  const bmr = calcBMR({ weightKg: profile.weightKg, heightCm: profile.heightCm, age, gender: profile.gender })
  const tdee = calcTDEE(bmr, profile.activity)
  const target = calcTarget(tdee, profile.deficit)

  const today = todayISO()
  const todayEntries = entries.filter((e) => e.date === today)
  const consumed = todayEntries.reduce((s, e) => s + (e.calories || 0), 0)
  const protein = todayEntries.reduce((s, e) => s + (e.protein_g || 0), 0)
  const carbs = todayEntries.reduce((s, e) => s + (e.carbs_g || 0), 0)
  const fat = todayEntries.reduce((s, e) => s + (e.fat_g || 0), 0)

  const deficitMet = consumed <= target
  const streak = calcStreak(entries, target, today)

  // Total macro grams for percentage calculations
  const totalGrams = protein + carbs + fat
  const pPct = totalGrams ? (protein / totalGrams) * 100 : 0
  const cPct = totalGrams ? (carbs / totalGrams) * 100 : 0
  const fPct = totalGrams ? (fat / totalGrams) * 100 : 0

  return (
    <div className="max-w-md mx-auto pb-6 space-y-6">
      <div className="text-center">
        <div className="text-paper-500 text-xs font-semibold uppercase tracking-widest">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
        <h1 className="font-display text-3xl font-bold mt-1.5 bg-gradient-to-r from-paper-100 via-paper-100 to-ember-300 bg-clip-text text-transparent">
          Hey {profile.name?.split(' ')[0] || 'there'} 👋
        </h1>
      </div>

      {streak > 0 && (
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
            <span>On track — deficit of <strong className="font-mono text-base font-bold">{round(target - consumed)}</strong> kcal left today.</span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-base">⚠</span>
            <span><strong className="font-mono text-base font-bold">{round(consumed - target)}</strong> kcal over target limit.</span>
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
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold mb-4">Today's macros</div>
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
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft">
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold mb-4">Logged today ({todayEntries.length})</div>
        {todayEntries.length === 0 ? (
          <div className="text-center py-4">
            <span className="text-2xl mb-1.5 block opacity-60">🍽</span>
            <p className="text-sm text-paper-500 font-medium">Nothing logged yet. Head to Log tab to add meals.</p>
          </div>
        ) : (
          <ul className="space-y-3.5">
            {todayEntries.map((e, idx) => (
              <li key={e.id} className="flex items-center justify-between gap-3 border-b border-ink-800/40 last:border-0 pb-3 last:pb-0 animate-fade-in-up" style={{ animationDelay: `${idx * 0.05}s` }}>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-paper-100 truncate">{e.name}</div>
                  <div className="flex items-center gap-1.5 text-xs text-paper-500 mt-0.5">
                    <span className="bg-ink-800 px-1.5 py-0.5 rounded text-[10px] uppercase font-semibold text-paper-300">{e.meal}</span>
                    <span>·</span>
                    <span>{e.quantity || '1 serving'}</span>
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-ember-400 shrink-0 bg-ember-500/5 border border-ember-500/10 rounded-xl px-3 py-1.5 shadow-sm">
                  {round(e.calories)} kcal
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
