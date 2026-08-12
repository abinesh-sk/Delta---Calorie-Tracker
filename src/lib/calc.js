// All calculation logic lives here, isolated from UI.

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary', hint: 'Little to no movement, desk-bound', factor: 1.2 },
  { id: 'light', label: 'Lightly active', hint: 'Short walks, some daily movement', factor: 1.375 },
  { id: 'moderate', label: 'Moderately active', hint: 'Regular walks or light training', factor: 1.55 },
  { id: 'very', label: 'Very active', hint: 'Hard training or physical job', factor: 1.725 }
]

export function calcAge(dob) {
  if (!dob) return null
  const b = new Date(dob)
  const t = new Date()
  let age = t.getFullYear() - b.getFullYear()
  const m = t.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age--
  return age
}

export function calcBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null
  const h = heightCm / 100
  return weightKg / (h * h)
}

export function bmiCategory(bmi) {
  if (bmi == null) return null
  if (bmi < 18.5) return { label: 'Underweight', color: 'text-sky-300' }
  if (bmi < 25) return { label: 'Normal', color: 'text-sage-400' }
  if (bmi < 30) return { label: 'Overweight', color: 'text-ember-400' }
  return { label: 'Obese', color: 'text-rust-400' }
}

// Mifflin-St Jeor
export function calcBMR({ weightKg, heightCm, age, gender }) {
  if (!weightKg || !heightCm || !age || !gender) return null
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return gender === 'male' ? base + 5 : base - 161
}

export function calcTDEE(bmr, activityId) {
  if (!bmr) return null
  const level = ACTIVITY_LEVELS.find((a) => a.id === activityId) || ACTIVITY_LEVELS[0]
  return bmr * level.factor
}

export function calcTarget(tdee, deficit) {
  if (!tdee) return null
  return Math.max(1200, Math.round(tdee - deficit))
}

export function round(n, d = 0) {
  if (n == null) return null
  const f = 10 ** d
  return Math.round(n * f) / f
}

function isoOf(date) {
  const off = date.getTimezoneOffset()
  const local = new Date(date.getTime() - off * 60000)
  return local.toISOString().slice(0, 10)
}

// Consecutive-day streak of "deficit met" (daily total <= target), counted
// backward from today. A day only counts if food was actually logged for it.
export function calcStreak(entries, target, todayStr) {
  if (!target) return 0
  const totals = {}
  entries.forEach((e) => {
    totals[e.date] = (totals[e.date] || 0) + (e.calories || 0)
  })

  let streak = 0
  const cursor = new Date(todayStr + 'T00:00:00')

  // Only count today if it's already logged and under target; an
  // incomplete/empty today shouldn't break or falsely start the streak.
  if (totals[todayStr] !== undefined) {
    if (totals[todayStr] <= target) streak++
    else return 0
  }

  cursor.setDate(cursor.getDate() - 1)
  while (true) {
    const key = isoOf(cursor)
    if (totals[key] !== undefined && totals[key] <= target) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}

