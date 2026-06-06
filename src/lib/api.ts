import { detectCrisis } from '../shared/crisis'
import { generateFallbackSupport } from './fallback'
import { parseSupport, type SupportRequest, type WellnessSupport } from './supportSchema'

export interface SupportResponse {
  support: WellnessSupport
  /** Whether the support came from the AI model or the local rule-based fallback. */
  source: 'ai' | 'fallback'
  /** Whether crisis language was detected (drives the helpline banner). */
  crisis: boolean
}

const REQUEST_TIMEOUT_MS = 30_000

/**
 * Ask our own server for wellness support. The Anthropic key lives only on the
 * server — the browser never sees it. If anything goes wrong (no key, offline,
 * upstream error, malformed output), we fall back to local rule-based support
 * so the student always gets a helpful, safe response.
 */
export async function fetchSupport(req: SupportRequest): Promise<SupportResponse> {
  const localCrisis = detectCrisis(req.latestReflection)
  const fallback = (): SupportResponse => ({
    support: generateFallbackSupport(req),
    source: 'fallback',
    crisis: localCrisis,
  })

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal: controller.signal,
    })
    if (!res.ok) return fallback()

    const data: unknown = await res.json()
    const body = data as { support?: unknown; crisis?: boolean }
    const support = parseSupport(body.support)
    if (!support) return fallback()

    return {
      support,
      source: 'ai',
      crisis: body.crisis === true || localCrisis,
    }
  } catch {
    return fallback()
  } finally {
    clearTimeout(timeout)
  }
}
