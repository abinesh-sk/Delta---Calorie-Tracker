import React, { useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { buildSummary } from '../lib/report.js'
import { generateReport } from '../lib/gemini.js'
import { round } from '../lib/calc.js'

const PERIODS = [
  { id: 'weekly', label: 'Weekly', days: 7 },
  { id: 'monthly', label: 'Monthly', days: 30 }
]

function StatPill({ label, value }) {
  return (
    <div className="bg-[#14171C]/70 border border-ink-800/40 rounded-xl px-3 py-3 text-center shadow-sm">
      <div className="font-mono text-base font-bold text-paper-100">{value}</div>
      <div className="text-[10px] font-semibold text-paper-500 uppercase tracking-wider mt-1">{label}</div>
    </div>
  )
}

export default function Report({ entries, weights, target, geminiKey, geminiModel }) {
  const [period, setPeriod] = useState('weekly')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const days = PERIODS.find((p) => p.id === period).days
  const summary = useMemo(() => buildSummary({ entries, weights, target, days }), [entries, weights, target, days])

  const run = async () => {
    setError('')
    setLoading(true)
    setReport(null)
    try {
      const text = await generateReport({ apiKey: geminiKey, model: geminiModel, period, summaryText: summary.text })
      setReport(text)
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

  const { stats } = summary

  return (
    <div className="max-w-md mx-auto pb-6 space-y-6">
      <h1 className="font-display text-2xl font-semibold">AI Report</h1>

      {/* Period Tabs Selector */}
      <div className="flex gap-1.5 bg-[#14171C]/70 border border-ink-800/60 rounded-xl p-1 backdrop-blur-md">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            onClick={() => { setPeriod(p.id); setReport(null) }}
            className={`flex-1 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
              period === p.id ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-ink-950 shadow-md font-bold' : 'text-paper-500 hover:text-paper-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Stats summary panel */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft border border-ink-800/40">
        <div className="text-paper-500 text-xs uppercase tracking-wider font-semibold mb-4">
          Last {days} days summary
        </div>
        <div className="grid grid-cols-3 gap-3 mb-3">
          <StatPill label="Days logged" value={`${stats.daysLogged}/${days}`} />
          <StatPill label="Avg intake" value={stats.daysLogged ? `${round(stats.avgCalories)} kcal` : '—'} />
          <StatPill label="On Target" value={stats.daysLogged ? `${stats.daysUnderTarget} days` : '—'} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <StatPill label="Avg protein" value={stats.daysLogged ? `${round(stats.avgProtein)}g` : '—'} />
          <StatPill label="Avg carbs" value={stats.daysLogged ? `${round(stats.avgCarbs)}g` : '—'} />
          <StatPill label="Avg fat" value={stats.daysLogged ? `${round(stats.avgFat)}g` : '—'} />
        </div>
        
        {stats.weightChange != null && (
          <div className="mt-4 pt-3 border-t border-ink-800/50 flex items-center justify-center gap-2 text-sm font-semibold">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${stats.weightChange <= 0 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'}`}>
              <span>{stats.weightChange <= 0 ? '▼' : '▲'}</span>
              <span>{Math.abs(round(stats.weightChange, 1))} kg</span>
            </span>
            <span className="text-paper-400 font-medium">weight change this period</span>
          </div>
        )}
      </div>

      {!geminiKey ? (
        <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3.5 shadow-sm flex items-start gap-2.5">
          <span className="text-base leading-none mt-0.5">ℹ</span>
          <div>
            Please add a <strong className="font-semibold underline">Gemini API key</strong> in the Settings tab to generate personalized AI coach progress reports.
          </div>
        </div>
      ) : (
        <button
          onClick={run}
          disabled={loading || stats.daysLogged === 0}
          className="w-full btn-premium bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-ink-950 font-bold rounded-xl py-3.5 shadow-md shadow-ember-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4 text-ink-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              AI coach analyzing data...
            </span>
          ) : report ? 'Regenerate Coaching Report' : `Generate AI Coach Report`}
        </button>
      )}

      {stats.daysLogged === 0 && (
        <p className="text-xs text-center text-paper-500 font-medium">Log your diet first to gather enough data points for analysis.</p>
      )}

      {error && (
        <div className="text-sm font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3.5 shadow-sm animate-fade-in-up">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="glass-card rounded-2xl px-5 py-6 shadow-soft border border-ink-800/40 space-y-4 animate-pulse">
          <div className="h-5 bg-ink-800 rounded-md w-1/3"></div>
          <div className="space-y-2">
            <div className="h-4 bg-ink-800 rounded-md"></div>
            <div className="h-4 bg-ink-800 rounded-md w-5/6"></div>
            <div className="h-4 bg-ink-800 rounded-md w-4/5"></div>
          </div>
          <div className="h-5 bg-ink-800 rounded-md w-1/2 pt-4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-ink-800 rounded-md"></div>
            <div className="h-4 bg-ink-800 rounded-md w-11/12"></div>
          </div>
        </div>
      )}

      {/* AI Coaching Prose Report */}
      {report && (
        <div className="glass-card rounded-2xl px-6 py-6 shadow-soft border border-ink-800/40 prose-report animate-fade-in-up">
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-ink-800/40">
            <span className="text-xl">✨</span>
            <div className="text-xs font-bold text-ember-300 uppercase tracking-widest">Personal Coach Analysis</div>
          </div>
          
          <ReactMarkdown
            components={{
              h2: (p) => <h2 className="font-display text-sm font-bold text-ember-400 uppercase tracking-wider mt-5 first:mt-0 mb-2.5 pb-0.5 border-b border-ink-800/20" {...p} />,
              p: (p) => <p className="text-xs text-paper-200 leading-relaxed mb-4" {...p} />,
              ul: (p) => <ul className="list-disc list-inside text-xs text-paper-200 space-y-2 mb-4 pl-1" {...p} />,
              li: (p) => <li className="leading-relaxed" {...p} />,
              strong: (p) => <strong className="text-paper-100 font-bold" {...p} />
            }}
          >
            {report}
          </ReactMarkdown>
        </div>
      )}
    </div>
  )
}
