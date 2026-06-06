import type { CheckIn } from '../shared/domain'

const STORAGE_KEY = 'mindease.checkins.v1'

/** localStorage may be unavailable (SSR, tests, privacy mode) — guard access. */
function getStore(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function loadCheckIns(): CheckIn[] {
  const store = getStore()
  if (!store) return []
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    // Trust-but-verify the bare minimum so a corrupt entry can't crash the app.
    return parsed.filter(
      (e): e is CheckIn =>
        typeof e === 'object' && e !== null && typeof (e as CheckIn).ts === 'number',
    )
  } catch {
    return []
  }
}

export function saveCheckIns(entries: CheckIn[]): void {
  const store = getStore()
  if (!store) return
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // Quota or serialization error — fail silently; data stays in memory.
  }
}

/** Generate a stable id, preferring crypto.randomUUID where available. */
export function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID()
    }
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
