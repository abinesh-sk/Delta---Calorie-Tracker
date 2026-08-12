const KEYS = {
  profile: 'delta.profile',
  entries: 'delta.entries', // food log entries
  weights: 'delta.weights', // weight history points
  geminiKey: 'delta.geminiKey'
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or unavailable — fail silently, app still works in-session
  }
}

export const storage = {
  getProfile: () => read(KEYS.profile, null),
  setProfile: (p) => write(KEYS.profile, p),

  getEntries: () => read(KEYS.entries, []),
  setEntries: (e) => write(KEYS.entries, e),

  getWeights: () => read(KEYS.weights, []),
  setWeights: (w) => write(KEYS.weights, w),

  getGeminiKey: () => read(KEYS.geminiKey, ''),
  setGeminiKey: (k) => write(KEYS.geminiKey, k)
}

export function todayISO() {
  const d = new Date()
  const off = d.getTimezoneOffset()
  const local = new Date(d.getTime() - off * 60000)
  return local.toISOString().slice(0, 10)
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
