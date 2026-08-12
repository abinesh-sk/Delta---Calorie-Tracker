import React, { useState } from 'react'
import ProfileForm from './ProfileForm.jsx'
import { testKey, DEFAULT_MODEL } from '../lib/groq.js'

export default function Settings({ profile, onSaveProfile, groqKey, onSaveKey, groqModel, onSaveModel, onResetData }) {
  const [keyDraft, setKeyDraft] = useState(groqKey || '')
  const [modelDraft, setModelDraft] = useState(groqModel || DEFAULT_MODEL)
  const [testing, setTesting] = useState(false)
  const [testMsg, setTestMsg] = useState(null) // { ok, text }
  const [showProfile, setShowProfile] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const inputCls =
    'w-full bg-[#14171C]/80 border border-ink-700/60 rounded-xl px-4 py-3 text-paper-100 placeholder-paper-500 focus:border-ember-400 focus:bg-[#1A1E24] focus:ring-1 focus:ring-ember-400/20 outline-none transition-all duration-200'

  const saveKey = async () => {
    onSaveKey(keyDraft.trim())
    onSaveModel(modelDraft.trim() || DEFAULT_MODEL)
  }

  const runTest = async () => {
    setTesting(true)
    setTestMsg(null)
    try {
      await testKey(keyDraft.trim(), modelDraft.trim() || DEFAULT_MODEL)
      setTestMsg({ ok: true, text: 'Groq API Key works successfully!' })
    } catch (err) {
      setTestMsg({ ok: false, text: err.message })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="max-w-md mx-auto pb-6 space-y-5">
      <h1 className="font-display text-2xl font-semibold">Settings</h1>

      {/* Profile Section */}
      <div className="glass-card rounded-2xl px-5 py-4.5 shadow-soft border border-ink-800/40">
        <div className="flex items-center justify-between mb-2">
          <div className="text-paper-500 text-xs font-bold uppercase tracking-wider">User Profile</div>
          <button onClick={() => setShowProfile((s) => !s)} className="text-ember-400 text-xs font-bold hover:underline transition-all">
            {showProfile ? 'Close' : 'Modify'}
          </button>
        </div>
        {!showProfile ? (
          <div className="text-sm font-semibold text-paper-200 mt-2 bg-ink-800/20 rounded-xl px-3.5 py-3 border border-ink-700/10 flex flex-wrap gap-x-2.5 gap-y-1">
            <span>Name: <strong className="text-paper-100">{profile.name}</strong></span>
            <span className="text-paper-500">·</span>
            <span>Height: <strong className="text-paper-100">{profile.heightCm} cm</strong></span>
            <span className="text-paper-500">·</span>
            <span>Weight: <strong className="text-paper-100">{profile.weightKg} kg</strong></span>
            <span className="text-paper-500">·</span>
            <span className="capitalize">Gender: <strong className="text-paper-100">{profile.gender}</strong></span>
          </div>
        ) : (
          <div className="mt-4 border-t border-ink-800/40 pt-4">
            <ProfileForm
              initial={profile}
              standalone={false}
              onSave={(p) => {
                onSaveProfile(p)
                setShowProfile(false)
              }}
            />
          </div>
        )}
      </div>

      {/* API Key configuration */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft border border-ink-800/40 space-y-4">
        <div>
          <div className="text-paper-500 text-xs font-bold uppercase tracking-wider mb-2.5">Groq AI Engine</div>
          <p className="text-xs text-paper-400 leading-relaxed">
            AI food estimation runs locally in your browser to maintain total privacy. Get a free key at{' '}
            <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="text-ember-400 font-semibold underline hover:text-ember-300">
              console.groq.com/keys
            </a>
            .
          </p>
        </div>

        <input
          type="password"
          className={inputCls}
          value={keyDraft}
          onChange={(e) => setKeyDraft(e.target.value)}
          placeholder="Paste your Groq API Key (gsk_...)"
        />

        {/* Collapsible Advanced Model Settings */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-paper-400 hover:text-paper-200 text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <span>{showAdvanced ? '▼ Hide advanced model options' : '▶ Show advanced model options'}</span>
          </button>
          
          {showAdvanced && (
            <div className="mt-3 p-4 bg-ink-900/60 rounded-xl border border-ink-800/50 space-y-3 animate-fade-in-up">
              <label className="text-[10px] font-bold uppercase tracking-wider text-paper-500 block">Override Groq Model</label>
              <input
                className={inputCls}
                value={modelDraft}
                onChange={(e) => setModelDraft(e.target.value)}
                placeholder={DEFAULT_MODEL}
              />
              <p className="text-[10px] text-paper-500 leading-normal">
                By default, BurnLog automatically alternates between <strong>llama-3.3-70b-versatile</strong> (high accuracy for text & reports) and <strong>llama-3.2-11b-vision-preview</strong> (for photo estimations).
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={saveKey} className="flex-1 btn-premium bg-gradient-to-r from-amber-500 to-orange-500 text-ink-950 font-bold rounded-xl py-3 text-sm">
            Save
          </button>
          <button
            onClick={runTest}
            disabled={!keyDraft || testing}
            className="flex-1 border border-ink-700/80 disabled:opacity-40 disabled:scale-100 text-paper-300 font-semibold rounded-xl py-3 text-sm hover:border-ink-600 transition-all active:scale-[0.98]"
          >
            {testing ? 'Testing…' : 'Test Key'}
          </button>
        </div>

        {testMsg && (
          <div className={`text-xs font-semibold mt-3 p-2.5 rounded-lg text-center ${testMsg.ok ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' : 'bg-rose-500/10 text-rose-400 border border-rose-500/15'}`}>
            {testMsg.text}
          </div>
        )}
      </div>

      {/* Reset Data */}
      <div className="glass-card rounded-2xl px-5 py-5 shadow-soft border border-ink-800/40">
        <div className="text-paper-500 text-xs font-bold uppercase tracking-wider mb-2.5">Data Storage</div>
        <p className="text-xs text-paper-400 leading-relaxed mb-4">
          All profile logs, diet histories, and weigh-ins exist only inside this browser's secure cache database. Cleanses or resets will permanently delete them.
        </p>
        
        {!confirmReset ? (
          <button onClick={() => setConfirmReset(true)} className="text-rose-400 hover:text-rose-300 text-xs font-bold transition-all">
            Reset all user data
          </button>
        ) : (
          <div className="flex items-center gap-3 bg-rose-500/5 border border-rose-500/10 rounded-xl px-4 py-3 animate-fade-in-up">
            <span className="text-xs text-paper-300 font-medium">Reset everything?</span>
            <button onClick={onResetData} className="btn-premium bg-rose-500 hover:bg-rose-400 text-paper-100 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm">
              Confirm
            </button>
            <button onClick={() => setConfirmReset(false)} className="text-paper-500 hover:text-paper-300 text-xs font-semibold px-2">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
