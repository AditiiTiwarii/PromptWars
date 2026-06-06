import Anthropic from '@anthropic-ai/sdk'
import { detectCrisis } from '../src/shared/crisis'
import {
  SupportRequestSchema,
  WellnessSupportSchema,
  type WellnessSupport,
} from '../src/lib/supportSchema'
import { buildSystemPrompt, buildUserPrompt } from './prompt'

/** Error that carries an HTTP status so callers can map it to a response code. */
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'HttpError'
  }
}

export interface SupportResult {
  support: WellnessSupport
  crisis: boolean
}

const DEFAULT_MODEL = 'claude-opus-4-8'
const MAX_TOKENS = 1024

/**
 * Validate the request, call Claude with the response shape constrained by
 * structured outputs, and return validated wellness support. Throws HttpError
 * for misconfiguration / bad input / upstream issues — the client treats any
 * non-200 as a cue to use its local fallback.
 */
export async function generateSupport(rawBody: unknown): Promise<SupportResult> {
  const parsed = SupportRequestSchema.safeParse(rawBody)
  if (!parsed.success) {
    throw new HttpError(400, 'Invalid request.')
  }
  const req = parsed.data

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    // Misconfiguration — surface as unavailable so the client falls back gracefully.
    throw new HttpError(503, 'Support service is not configured.')
  }

  const crisis = detectCrisis(req.latestReflection)
  const client = new Anthropic({ apiKey })

  try {
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL ?? DEFAULT_MODEL,
      max_tokens: MAX_TOKENS,
      system: buildSystemPrompt(crisis),
      messages: [
        { role: 'user', content: buildUserPrompt(req) },
        { role: 'assistant', content: '{' }
      ],
    })

    const content = response.content[0]
    const rawText = content.type === 'text' ? content.text.trim() : ''
    const fullText = rawText.startsWith('{') ? rawText : '{' + rawText
    const support = JSON.parse(fullText)

    // Defence in depth: re-validate the model output before trusting it.
    const checked = WellnessSupportSchema.safeParse(support)
    if (!checked.success) {
      throw new HttpError(502, 'Could not build a wellness response.')
    }

    return { support: checked.data, crisis }
  } catch (err) {
    if (err instanceof HttpError) throw err
    // Log details server-side only; never leak upstream internals to the client.
    console.error('wellness support generation failed:', err)
    throw new HttpError(502, 'Could not build a wellness response.')
  }
}
