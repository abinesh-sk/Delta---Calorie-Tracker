import React, { useState } from 'react'
import { uid, todayISO } from '../lib/storage.js'
import { round } from '../lib/calc.js'

const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner', 'Other']

export default function LogFood({ onAdd, date, onDateChange, target, todayConsumed }) {
  const [meal, setMeal] = useState('Lunch')

  // manual form states
  const [mName, setMName] = useState('')
  const [mQty, setMQty] = useState('')
  const [mCal, setMCal] = useState('')
  const [mProtein, setMProtein] = useState('')
  const [mCarbs, setMCarbs] = useState('')
  const [mFat, setMFat] = useState('')
  const [showMacros, setShowMacros] = useState(false)
  const [confirmMsg, setConfirmMsg] = useState(null)

  const resetAll = () => {
    setMName('')
    setMQty('')
    setMCal('')
    setMProtein('')
    setMCarbs('')
    setMFat('')
    setShowMacros(false)
  }

  const flashRemaining = (justAdded) => {
    if (!target) {
      setConfirmMsg(`Added ${round(justAdded)} kcal successfully.`)
      setTimeout(() => setConfirmMsg(null), 5000)
      return
    }
    const left = target - (todayConsumed + justAdded)
    setConfirmMsg(
      date === todayISO()
        ? left >= 0
          ? `Added ${round(justAdded)} kcal — you have ${round(left)} kcal remaining for today.`
          : `Added ${round(justAdded)} kcal — you are ${round(-left)} kcal over your target.`
        : `Added ${round(justAdded)} kcal to ${date}.`
    )
    setTimeout(() => setConfirmMsg(null), 5000)
  }

  const addEntry = (entry) => {
    onAdd({
      id: uid(),
      date,
      meal,
      loggedAt: new Date().toISOString(),
      ...entry
    })
  }

  const submitManual = (e) => {
    e.preventDefault()
    if (!mName || !mCal) return
    const cal = parseFloat(mCal)
    addEntry({
      name: mName,
      quantity: mQty || '1 serving',
      calories: cal,
      protein_g: parseFloat(mProtein) || 0,
      carbs_g: parseFloat(mCarbs) || 0,
      fat_g: parseFloat(mFat) || 0
    })
    flashRemaining(cal)
    resetAll()
  }

  const inputCls =
    'w-full bg-[#14171C]/80 border border-ink-700/60 rounded-xl px-4 py-3 text-paper-100 placeholder-paper-500 focus:border-ember-400 focus:bg-[#1A1E24] focus:ring-1 focus:ring-ember-400/20 outline-none transition-all duration-200'
  const selectCls =
    'w-full bg-[#14171C]/80 border border-ink-700/60 rounded-xl px-4 py-3 text-paper-100 focus:border-ember-400 focus:bg-[#1A1E24] outline-none transition-all duration-200 appearance-none cursor-pointer'

  return (
    <div className="max-w-md mx-auto pb-6 space-y-5">
      <h1 className="font-display text-2xl font-semibold">Log Food</h1>

      {confirmMsg && (
        <div className="text-sm font-semibold text-emerald-400 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/25 rounded-xl px-4 py-3.5 shadow-sm animate-fade-in-up">
          {confirmMsg}
        </div>
      )}

      {/* Date & Meal Selectors */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Date</label>
          <div className="relative">
            <input type="date" value={date} max={todayISO()} onChange={(e) => onDateChange(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Meal</label>
          <div className="relative">
            <select value={meal} onChange={(e) => setMeal(e.target.value)} className={selectCls}>
              {MEALS.map((m) => (
                <option key={m} className="bg-ink-900">{m}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-paper-500">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Input Form */}
      <form onSubmit={submitManual} className="space-y-4 animate-fade-in-up">
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Food name</label>
          <input className={inputCls} value={mName} onChange={(e) => setMName(e.target.value)} placeholder="e.g. Oats with banana and milk" required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Quantity</label>
            <input className={inputCls} value={mQty} onChange={(e) => setMQty(e.target.value)} placeholder="e.g. 1 bowl, 200g" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Calories</label>
            <input type="number" className={inputCls} value={mCal} onChange={(e) => setMCal(e.target.value)} placeholder="e.g. 350" required />
          </div>
        </div>

        <div className="pt-1">
          {!showMacros ? (
            <button type="button" onClick={() => setShowMacros(true)} className="text-ember-400 hover:text-ember-300 text-xs font-semibold transition-colors flex items-center gap-1">
              <span>+ Add macronutrients (optional)</span>
            </button>
          ) : (
            <div className="glass-card rounded-xl p-4 space-y-3.5 shadow-soft border border-ink-800/40">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs uppercase tracking-wider text-paper-500 font-bold">Macros (grams)</span>
                <button type="button" onClick={() => { setShowMacros(false); setMProtein(''); setMCarbs(''); setMFat('') }} className="text-paper-500 hover:text-paper-300 text-xs font-medium">Hide</button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Protein</label>
                  <input type="number" className={inputCls} value={mProtein} onChange={(e) => setMProtein(e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Carbs</label>
                  <input type="number" className={inputCls} value={mCarbs} onChange={(e) => setMCarbs(e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Fat</label>
                  <input type="number" className={inputCls} value={mFat} onChange={(e) => setMFat(e.target.value)} placeholder="0" />
                </div>
              </div>
            </div>
          )}
        </div>

        <button type="submit" className="w-full btn-premium bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-ink-950 font-bold rounded-xl py-3.5 shadow-md shadow-ember-500/10">
          Add to log
        </button>
      </form>
    </div>
  )
}
