/**
 * Lightweight, conservative detection of language that suggests a student may
 * be in serious distress. This is NOT a diagnostic tool — it only decides
 * whether to surface crisis helpline resources prominently and to ask the model
 * to respond with extra care. False positives are acceptable; we'd rather show
 * a helpline one time too many than miss someone who needs it.
 */
const CRISIS_PATTERNS: RegExp[] = [
  /\bkill(ing)?\s+my\s*self\b/i,
  /\bend(ing)?\s+(my|it)\s+(life|all)\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bsuicid(e|al)\b/i,
  /\bself[-\s]?harm\b/i,
  /\bcut(ting)?\s+my\s*self\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|going on)\b/i,
  /\bcan('?t| ?not)\s+(go on|do this anymore|take (it|this) anymore)\b/i,
  /\bbetter\s+off\s+(dead|without me)\b/i,
  /\bgive\s+up\s+on\s+(life|everything)\b/i,
]

export function detectCrisis(text: string): boolean {
  if (!text) return false
  return CRISIS_PATTERNS.some((re) => re.test(text))
}

/** India-focused mental-health helplines (the app targets Indian exam aspirants). */
export const CRISIS_RESOURCES = [
  { name: 'Tele-MANAS (Govt. of India)', contact: '14416 / 1-800-891-4416', note: '24×7, free, multilingual' },
  { name: 'KIRAN Mental Health Helpline', contact: '1800-599-0019', note: '24×7, free' },
  { name: 'iCall (TISS)', contact: '9152987821', note: 'Mon–Sat, 8am–10pm' },
  { name: 'Emergency', contact: '112', note: 'If you are in immediate danger' },
] as const
