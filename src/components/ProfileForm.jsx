import React, { useState } from 'react'
import { ACTIVITY_LEVELS } from '../lib/calc.js'

export default function ProfileForm({ initial, onSave, standalone = true }) {
  const [form, setForm] = useState(
    initial || {
      name: '',
      gender: 'male',
      dob: '',
      heightCm: '',
      weightKg: '',
      activity: 'sedentary',
      deficit: 400
    }
  )

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    onSave({
      ...form,
      heightCm: parseFloat(form.heightCm),
      weightKg: parseFloat(form.weightKg),
      deficit: parseFloat(form.deficit)
    })
  }

  const inputCls =
    'w-full bg-ink-800 border border-ink-700 rounded-xl px-4 py-3 text-paper-100 placeholder-paper-500 focus:border-ember-400 transition-colors'
  const labelCls = 'text-xs uppercase tracking-wide text-paper-500 mb-1.5 block'

  return (
    <form onSubmit={submit} className={standalone ? 'max-w-md mx-auto' : ''}>
      {standalone && (
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-semibold text-paper-100">Set up your profile</h1>
          <p className="text-paper-500 mt-2 text-sm">
            This powers your BMI, BMR and daily calorie target. You can edit it anytime in Settings.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelCls}>Name</label>
          <input className={inputCls} value={form.name} onChange={set('name')} placeholder="Abinesh" required />
        </div>

        <div>
          <label className={labelCls}>Gender</label>
          <select className={inputCls} value={form.gender} onChange={set('gender')}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>

        <div>
          <label className={labelCls}>Date of birth</label>
          <input type="date" className={inputCls} value={form.dob} onChange={set('dob')} required />
        </div>

        <div>
          <label className={labelCls}>Height (cm)</label>
          <input
            type="number"
            step="0.1"
            className={inputCls}
            value={form.heightCm}
            onChange={set('heightCm')}
            placeholder="183"
            required
          />
        </div>

        <div>
          <label className={labelCls}>Weight (kg)</label>
          <input
            type="number"
            step="0.1"
            className={inputCls}
            value={form.weightKg}
            onChange={set('weightKg')}
            placeholder="75.4"
            required
          />
        </div>

        <div className="col-span-2">
          <label className={labelCls}>Lifestyle / activity level</label>
          <div className="space-y-2">
            {ACTIVITY_LEVELS.map((lvl) => (
              <label
                key={lvl.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${
                  form.activity === lvl.id
                    ? 'border-ember-400 bg-ember-400/10'
                    : 'border-ink-700 bg-ink-800 hover:border-ink-600'
                }`}
              >
                <div>
                  <div className="text-sm font-medium text-paper-100">{lvl.label}</div>
                  <div className="text-xs text-paper-500">{lvl.hint}</div>
                </div>
                <input
                  type="radio"
                  name="activity"
                  className="accent-ember-400"
                  checked={form.activity === lvl.id}
                  onChange={() => setForm((f) => ({ ...f, activity: lvl.id }))}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="col-span-2">
          <label className={labelCls}>Daily calorie deficit target: {form.deficit} kcal</label>
          <input
            type="range"
            min="200"
            max="700"
            step="50"
            value={form.deficit}
            onChange={set('deficit')}
            className="w-full accent-ember-400"
          />
          <div className="flex justify-between text-xs text-paper-500 mt-1">
            <span>200 · gentle</span>
            <span>400 · moderate</span>
            <span>700 · aggressive</span>
          </div>
        </div>
      </div>

      <button
        type="submit"
        className="w-full mt-6 bg-ember-400 hover:bg-ember-300 text-ink-950 font-semibold rounded-xl py-3.5 transition-colors"
      >
        {standalone ? 'Calculate & continue' : 'Save changes'}
      </button>
    </form>
  )
}
