import { round } from './calc.js'

function daysAgoISO(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

// Builds an aggregated, human-readable summary of the last `days` of data.
// This is what gets sent to the AI model — never raw entries — to keep the
// prompt small and consistent.
export function buildSummary({ entries, weights, target, days }) {
  const since = daysAgoISO(days - 1)
  const periodEntries = entries.filter((e) => e.date >= since)
  const periodWeights = weights.filter((w) => w.date >= since).sort((a, b) => a.date.localeCompare(b.date))

  const byDay = {}
  periodEntries.forEach((e) => {
    if (!byDay[e.date]) byDay[e.date] = { calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 }
    byDay[e.date].calories += e.calories || 0
    byDay[e.date].protein += e.protein_g || 0
    byDay[e.date].carbs += e.carbs_g || 0
    byDay[e.date].fat += e.fat_g || 0
    byDay[e.date].meals += 1
  })

  const loggedDays = Object.keys(byDay)
  const daysLogged = loggedDays.length
  const totalCalories = loggedDays.reduce((s, d) => s + byDay[d].calories, 0)
  const avgCalories = daysLogged ? totalCalories / daysLogged : 0
  const daysUnderTarget = loggedDays.filter((d) => target && byDay[d].calories <= target).length
  const avgProtein = daysLogged ? loggedDays.reduce((s, d) => s + byDay[d].protein, 0) / daysLogged : 0
  const avgCarbs = daysLogged ? loggedDays.reduce((s, d) => s + byDay[d].carbs, 0) / daysLogged : 0
  const avgFat = daysLogged ? loggedDays.reduce((s, d) => s + byDay[d].fat, 0) / daysLogged : 0

  const weightStart = periodWeights[0]?.value ?? null
  const weightEnd = periodWeights[periodWeights.length - 1]?.value ?? null
  const weightChange = weightStart != null && weightEnd != null ? weightEnd - weightStart : null

  const lines = []
  lines.push(`Period: last ${days} days (${since} to today).`)
  lines.push(`Daily calorie target: ${target ? Math.round(target) : 'not set'} kcal.`)
  lines.push(`Days with food logged: ${daysLogged} out of ${days}.`)
  if (daysLogged) {
    lines.push(`Average daily intake on logged days: ${round(avgCalories)} kcal.`)
    lines.push(`Days at or under target: ${daysUnderTarget} of ${daysLogged} logged days.`)
    lines.push(`Average macros per day: ${round(avgProtein)}g protein, ${round(avgCarbs)}g carbs, ${round(avgFat)}g fat.`)
  }
  if (weightStart != null && weightEnd != null) {
    lines.push(`Weight at start of period: ${weightStart} kg. Weight at end: ${weightEnd} kg. Change: ${round(weightChange, 1)} kg.`)
  } else {
    lines.push('Not enough weigh-ins in this period to show a weight change.')
  }
  if (daysLogged < days * 0.4) {
    lines.push('Note: logging was sparse this period, so trends are based on limited data.')
  }

  return {
    text: lines.join('\n'),
    stats: { daysLogged, avgCalories, daysUnderTarget, avgProtein, avgCarbs, avgFat, weightStart, weightEnd, weightChange }
  }
}
