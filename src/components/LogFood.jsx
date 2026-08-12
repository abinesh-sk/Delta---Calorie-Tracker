import React, { useRef, useState } from 'react'
import { estimateFromText, estimateFromImage } from '../lib/gemini.js'
import { uid, todayISO } from '../lib/storage.js'
import { round } from '../lib/calc.js'

const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner', 'Other']

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function resizeImage(file, maxSide = 768) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        if (width > height) {
          if (width > maxSide) {
            height = Math.round((height * maxSide) / width)
            width = maxSide
          }
        } else {
          if (height > maxSide) {
            width = Math.round((width * maxSide) / height)
            height = maxSide
          }
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.8)) // 80% JPEG compression
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function sumMacros(items) {
  return items.reduce(
    (acc, it) => ({
      calories: acc.calories + (it.calories || 0),
      protein: acc.protein + (it.protein_g || 0),
      carbs: acc.carbs + (it.carbs_g || 0),
      fat: acc.fat + (it.fat_g || 0)
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  )
}

export default function LogFood({ onAdd, geminiKey, geminiModel, date, onDateChange, target, todayConsumed }) {
  const [mode, setMode] = useState('manual') // manual | text | photo
  const [meal, setMeal] = useState('Lunch')

  // manual
  const [mName, setMName] = useState('')
  const [mQty, setMQty] = useState('')
  const [mCal, setMCal] = useState('')
  const [mProtein, setMProtein] = useState('')
  const [mCarbs, setMCarbs] = useState('')
  const [mFat, setMFat] = useState('')
  const [showMacros, setShowMacros] = useState(false)

  // AI text
  const [description, setDescription] = useState('')

  // AI photo
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoNote, setPhotoNote] = useState('')
  const fileInputRef = useRef(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiResult, setAiResult] = useState(null) // { items, total_calories, notes }
  const [confirmMsg, setConfirmMsg] = useState(null)

  const resetAll = () => {
    setMName('')
    setMQty('')
    setMCal('')
    setMProtein('')
    setMCarbs('')
    setMFat('')
    setShowMacros(false)
    setDescription('')
    setPhotoFile(null)
    setPhotoPreview(null)
    setPhotoNote('')
    setAiResult(null)
    setError('')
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

  const runTextEstimate = async () => {
    setError('')
    setAiResult(null)
    if (!description.trim()) return
    setLoading(true)
    try {
      const res = await estimateFromText({ apiKey: geminiKey, model: geminiModel, description })
      setAiResult(res)
    } catch (err) {
      if (err.message.includes('429') || err.message.toLowerCase().includes('rate limit')) {
        setError("Rate limit reached (429). Gemini's free tier limits tokens per minute. Please wait 10 seconds and try again!")
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    try {
      const dataUrl = await resizeImage(file, 480) // Downscale to 480px to significantly reduce tokens & avoid Gemini API Rate Limits
      setPhotoPreview(dataUrl)
    } catch (err) {
      const fallbackUrl = await fileToDataUrl(file)
      setPhotoPreview(fallbackUrl)
    }
    setAiResult(null)
    setError('')
  }

  const runPhotoEstimate = async () => {
    if (!photoPreview) return
    setError('')
    setAiResult(null)
    setLoading(true)
    try {
      const res = await estimateFromImage({ apiKey: geminiKey, model: geminiModel, imageDataUrl: photoPreview, note: photoNote })
      setAiResult(res)
    } catch (err) {
      if (err.message.includes('429') || err.message.toLowerCase().includes('rate limit')) {
        setError("Rate limit reached (429). Gemini's free tier limits tokens per minute. Please wait 10 seconds and try again!")
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const confirmAiResult = () => {
    if (!aiResult) return
    const items = aiResult.items?.length
      ? aiResult.items
      : aiResult.total_calories
      ? [{ name: description || 'AI estimate', quantity: '', calories: aiResult.total_calories, protein_g: 0, carbs_g: 0, fat_g: 0 }]
      : []
    items.forEach((it) =>
      addEntry({
        name: it.name,
        quantity: it.quantity || '',
        calories: it.calories || 0,
        protein_g: it.protein_g || 0,
        carbs_g: it.carbs_g || 0,
        fat_g: it.fat_g || 0
      })
    )
    const totals = sumMacros(items)
    flashRemaining(totals.calories)
    resetAll()
  }

  const inputCls =
    'w-full bg-[#14171C]/80 border border-ink-700/60 rounded-xl px-4 py-3 text-paper-100 placeholder-paper-500 focus:border-ember-400 focus:bg-[#1A1E24] focus:ring-1 focus:ring-ember-400/20 outline-none transition-all duration-200'
  const selectCls =
    'w-full bg-[#14171C]/80 border border-ink-700/60 rounded-xl px-4 py-3 text-paper-100 focus:border-ember-400 focus:bg-[#1A1E24] outline-none transition-all duration-200 appearance-none cursor-pointer'
  
  const tabCls = (active) =>
    `flex-1 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
      active ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-ink-950 shadow-md font-bold' : 'text-paper-500 hover:text-paper-200'
    }`

  const aiTotals = aiResult
    ? sumMacros(aiResult.items || (aiResult.total_calories ? [{ calories: aiResult.total_calories }] : []))
    : null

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

      {/* Input Mode Tabs */}
      <div className="flex gap-1.5 bg-[#14171C]/70 border border-ink-800/60 rounded-xl p-1 backdrop-blur-md">
        <button className={tabCls(mode === 'manual')} onClick={() => { setMode('manual'); resetAll() }}>
          Manual
        </button>
        <button className={tabCls(mode === 'text')} onClick={() => { setMode('text'); resetAll() }}>
          AI Text
        </button>
        <button className={tabCls(mode === 'photo')} onClick={() => { setMode('photo'); resetAll() }}>
          AI Photo
        </button>
      </div>

      {!geminiKey && mode !== 'manual' && (
        <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3 shadow-sm flex items-start gap-2.5">
          <span className="text-base leading-none mt-0.5">ℹ</span>
          <div>
            Please add a <strong className="font-semibold underline">Gemini API key</strong> in the Settings tab to unlock the high-accuracy AI food estimation assistant.
          </div>
        </div>
      )}

      {/* Manual Input Form */}
      {mode === 'manual' && (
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
      )}

      {/* AI Text Mode */}
      {mode === 'text' && (
        <div className="space-y-4 animate-fade-in-up">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Describe what you ate</label>
            <textarea
              className={inputCls + ' min-h-[110px] resize-none scroll-thin'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 2 wheat rotis with a small cup of paneer butter masala and a cup of black coffee"
              disabled={!geminiKey}
            />
          </div>
          <button
            onClick={runTextEstimate}
            disabled={!geminiKey || loading || !description.trim()}
            className="w-full btn-premium bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-ink-950 font-bold rounded-xl py-3.5 shadow-md disabled:opacity-40 disabled:scale-100 disabled:cursor-not-allowed transition-all duration-200"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4 text-ink-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analyzing meal...
              </span>
            ) : 'Estimate calories'}
          </button>
        </div>
      )}

      {/* AI Photo Mode */}
      {mode === 'photo' && (
        <div className="space-y-4 animate-fade-in-up">
          <input ref={fileInputRef} type="file" accept="image/*" onChange={onPickPhoto} className="hidden" />
          
          {photoPreview ? (
            <div className="relative rounded-xl overflow-hidden border border-ink-800 shadow-lg">
              <img src={photoPreview} alt="Selected food preview" className="w-full max-h-64 object-cover" />
              <button
                onClick={() => { setPhotoFile(null); setPhotoPreview(null); setAiResult(null) }}
                className="absolute top-3.5 right-3.5 bg-ink-950/80 backdrop-blur-sm border border-ink-700/50 text-paper-100 text-[11px] font-semibold px-3 py-1.5 rounded-full hover:bg-ink-900 transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!geminiKey}
              className="w-full border-2 border-dashed border-ink-700/80 hover:border-ember-400/40 bg-[#14171C]/50 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl py-12 px-6 text-paper-500 hover:text-paper-200 transition-all duration-300 flex flex-col items-center justify-center gap-2 group"
            >
              <div className="p-3.5 rounded-full bg-ink-800/40 border border-ink-700/20 group-hover:scale-110 transition-transform duration-300">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-paper-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                </svg>
              </div>
              <span className="text-sm font-semibold tracking-wide">Take or select a photo of food</span>
              <span className="text-xs text-paper-500">Camera capture or photo library upload</span>
            </button>
          )}

          {photoPreview && (
            <>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 mb-1.5 block">Additional note (optional)</label>
                <input
                  className={inputCls}
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                  placeholder="e.g. large bowl, extra paneer..."
                />
              </div>
              <button
                onClick={runPhotoEstimate}
                disabled={loading}
                className="w-full btn-premium bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-ink-950 font-bold rounded-xl py-3.5 shadow-md shadow-ember-500/10"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-ink-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing Photo (AI Vision)...
                  </span>
                ) : 'Estimate calories'}
              </button>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="text-sm font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3.5 shadow-sm animate-fade-in-up">
          {error}
        </div>
      )}

      {/* AI Estimation Result Sheet */}
      {aiResult && (
        <div className="glass-card rounded-2xl px-5 py-5 shadow-soft border border-ink-800/40 animate-fade-in-up">
          <div className="flex justify-between items-center mb-4 pb-1 border-b border-ink-800/40">
            <div className="text-paper-300 text-xs uppercase tracking-wider font-bold">Estimation Details</div>
            <span className="bg-ember-500/10 border border-ember-500/20 text-ember-400 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">AI Output</span>
          </div>

          <ul className="space-y-3.5 mb-5">
            {(aiResult.items || []).map((it, i) => (
              <li key={i} className="border-b border-ink-800/30 last:border-0 pb-3 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-paper-100 truncate">{it.name}</div>
                    <div className="text-xs text-paper-500 mt-0.5">{it.quantity || '1 portion'}</div>
                  </div>
                  <div className="font-mono text-sm font-bold text-ember-400 shrink-0">{round(it.calories)} kcal</div>
                </div>
                {(it.protein_g || it.carbs_g || it.fat_g) && (
                  <div className="flex gap-4 mt-2 text-[11px] font-semibold text-paper-500">
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-ember-500"></span> P {round(it.protein_g)}g</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-sage-400"></span> C {round(it.carbs_g)}g</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-rust-400"></span> F {round(it.fat_g)}g</span>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="bg-[#14171C]/80 border border-ink-850 rounded-xl px-4 py-3.5 mb-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-paper-300">Estimated Totals</span>
              <span className="font-mono text-lg font-extrabold text-ember-400">
                {round(aiResult.total_calories ?? aiTotals?.calories)} kcal
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-ink-800/50">
              <div>
                <div className="font-mono text-sm font-bold text-ember-300">{round(aiTotals?.protein)}g</div>
                <div className="text-[10px] text-paper-500 font-semibold uppercase tracking-wide">Protein</div>
              </div>
              <div>
                <div className="font-mono text-sm font-bold text-sage-400">{round(aiTotals?.carbs)}g</div>
                <div className="text-[10px] text-paper-500 font-semibold uppercase tracking-wide">Carbs</div>
              </div>
              <div>
                <div className="font-mono text-sm font-bold text-rust-400">{round(aiTotals?.fat)}g</div>
                <div className="text-[10px] text-paper-500 font-semibold uppercase tracking-wide">Fat</div>
              </div>
            </div>
          </div>

          {aiResult.notes && (
            <div className="text-xs italic text-paper-400 bg-ink-800/30 px-3.5 py-2.5 rounded-xl border border-ink-700/10 mb-5 leading-relaxed">
              * {aiResult.notes}
            </div>
          )}
          
          <div className="flex gap-3">
            <button onClick={resetAll} className="flex-1 border border-ink-700/80 hover:border-ink-600 text-paper-300 font-semibold rounded-xl py-3 text-sm transition-colors active:scale-[0.98]">
              Discard
            </button>
            <button onClick={confirmAiResult} className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold rounded-xl py-3 text-sm shadow-md shadow-emerald-500/10 active:scale-[0.98] transition-all duration-200">
              Confirm & Log
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
