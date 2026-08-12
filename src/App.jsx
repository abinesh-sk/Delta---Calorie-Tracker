import React, { useEffect, useState } from 'react'
import ProfileForm from './components/ProfileForm.jsx'
import Dashboard from './components/Dashboard.jsx'
import LogFood from './components/LogFood.jsx'
import History from './components/History.jsx'
import Report from './components/Report.jsx'
import Settings from './components/Settings.jsx'
import { storage, todayISO, uid } from './lib/storage.js'
import { calcAge, calcBMR, calcTDEE, calcTarget } from './lib/calc.js'
import { DEFAULT_MODEL } from './lib/gemini.js'

const TABS = [
  { id: 'dashboard', label: 'Today' },
  { id: 'log', label: 'Log' },
  { id: 'progress', label: 'Progress' },
  { id: 'report', label: 'Report' },
  { id: 'settings', label: 'Settings' }
]

function TabIcon({ id, className }) {
  if (id === 'dashboard') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
      </svg>
    )
  }
  if (id === 'log') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
      </svg>
    )
  }
  if (id === 'progress') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941" />
      </svg>
    )
  }
  if (id === 'report') {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l8.982-11.825a.9.9 0 00-.707-1.428H13.5l2.313-5.233A.9.9 0 0015 1.5H9a.9.9 0 00-.813.524L5 11h4.5l-2.313 5.233a.9.9 0 001.626.671L9.812 15.9z" />
      </svg>
    )
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  )
}

export default function App() {
  const [profile, setProfile] = useState(() => storage.getProfile())
  const [entries, setEntries] = useState(() => storage.getEntries())
  const [weights, setWeights] = useState(() => storage.getWeights())
  const [geminiKey, setGeminiKey] = useState(() => storage.getGeminiKey())
  const [geminiModel, setGeminiModel] = useState(() => localStorage.getItem('delta.geminiModel') || DEFAULT_MODEL)
  const [tab, setTab] = useState('dashboard')
  const [logDate, setLogDate] = useState(todayISO())

  useEffect(() => {
    if (profile) storage.setProfile(profile)
  }, [profile])

  useEffect(() => {
    storage.setEntries(entries)
  }, [entries])

  useEffect(() => {
    storage.setWeights(weights)
  }, [weights])

  useEffect(() => {
    storage.setGeminiKey(geminiKey)
  }, [geminiKey])

  useEffect(() => {
    localStorage.setItem('delta.geminiModel', geminiModel)
  }, [geminiModel])

  if (!profile) {
    return (
      <div className="relative min-h-screen px-5 py-10 flex flex-col justify-center overflow-hidden">
        {/* Glow ambient background lights */}
        <div className="glow-bg absolute top-[-20%] left-[-20%] w-[350px] h-[350px] bg-ember-500/10"></div>
        <div className="glow-bg absolute bottom-[-20%] right-[-20%] w-[350px] h-[350px] bg-sage-500/10"></div>
        
        <div className="animate-fade-in-up">
          <ProfileForm
            onSave={(p) => {
              setProfile(p)
              // seed the weight tracker with their current weight
              setWeights([{ id: uid(), date: todayISO(), value: p.weightKg }])
            }}
          />
        </div>
      </div>
    )
  }

  const age = calcAge(profile.dob)
  const bmr = calcBMR({ weightKg: profile.weightKg, heightCm: profile.heightCm, age, gender: profile.gender })
  const tdee = calcTDEE(bmr, profile.activity)
  const target = calcTarget(tdee, profile.deficit)

  const today = todayISO()
  const todayConsumed = entries.filter((e) => e.date === today).reduce((s, e) => s + (e.calories || 0), 0)

  const addEntry = (entry) => setEntries((prev) => [...prev, entry])
  const addWeight = (w) => {
    setWeights((prev) => {
      const next = prev.filter((x) => x.date !== w.date)
      return [...next, w]
    })
    // keep the profile's current weight in sync with the latest entry
    setProfile((p) => ({ ...p, weightKg: w.value }))
  }

  const deleteEntry = (id) => setEntries((prev) => prev.filter((e) => e.id !== id))

  const saveProfile = (p) => setProfile(p)

  const resetData = () => {
    localStorage.clear()
    setProfile(null)
    setEntries([])
    setWeights([])
    setGeminiKey('')
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden pb-12">
      {/* Decorative Glow Ambient backgrounds */}
      <div className="glow-bg absolute top-[-10%] right-[-10%] w-[300px] h-[300px] bg-ember-500/5"></div>
      <div className="glow-bg absolute bottom-[20%] left-[-15%] w-[400px] h-[400px] bg-sage-500/5"></div>

      <header className="sticky top-0 z-10 bg-[#0B0D10]/80 backdrop-blur-md border-b border-ink-800/40 px-5 py-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-tr from-ember-500 to-orange-500 text-ink-950 font-display font-bold shadow-md shadow-ember-500/20">
              D
            </span>
            <span className="font-display font-semibold tracking-tight text-paper-100 text-lg">Delta</span>
          </div>
          {profile && (
            <div className="text-xs text-paper-300 bg-ink-800/40 border border-ink-700/40 px-3 py-1.5 rounded-full backdrop-blur-sm">
              {profile.weightKg} kg · Target: {Math.round(target)} kcal
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 px-5 pt-6 pb-24 relative z-0">
        <div key={tab} className="animate-fade-in-up">
          {tab === 'dashboard' && <Dashboard profile={profile} entries={entries} onDeleteEntry={deleteEntry} />}
          {tab === 'log' && (
            <LogFood
              onAdd={addEntry}
              geminiKey={geminiKey}
              geminiModel={geminiModel}
              date={logDate}
              onDateChange={setLogDate}
              target={target}
              todayConsumed={logDate === today ? todayConsumed : 0}
            />
          )}
          {tab === 'progress' && (
            <History weights={weights} entries={entries} target={target} onAddWeight={addWeight} />
          )}
          {tab === 'report' && (
            <Report entries={entries} weights={weights} target={target} geminiKey={geminiKey} geminiModel={geminiModel} />
          )}
          {tab === 'settings' && (
            <Settings
              profile={profile}
              onSaveProfile={saveProfile}
              geminiKey={geminiKey}
              onSaveKey={setGeminiKey}
              geminiModel={geminiModel}
              onSaveModel={setGeminiModel}
              onResetData={resetData}
            />
          )}
        </div>
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-10 bg-[#0B0D10]/80 backdrop-blur-md border-t border-ink-800/40 px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-md mx-auto grid grid-cols-5 py-2">
          {TABS.map((t) => {
            const isActive = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center gap-1.5 py-1 text-[10px] font-medium transition-all duration-200 active:scale-95 ${
                  isActive ? 'text-ember-400' : 'text-paper-500 hover:text-paper-300'
                }`}
              >
                <div className={`p-1.5 rounded-xl transition-all duration-300 ${isActive ? 'bg-ember-500/10 scale-110' : 'bg-transparent'}`}>
                  <TabIcon id={t.id} className="w-5 h-5" />
                </div>
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
