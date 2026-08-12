import React, { useState } from 'react'
import ProfileForm from './ProfileForm.jsx'

export default function Settings({ profile, onSaveProfile, onResetData }) {
  const [showProfile, setShowProfile] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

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
