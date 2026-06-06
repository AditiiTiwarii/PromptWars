import { GoogleGenerativeAI } from '@google/generative-ai'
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

const DEFAULT_MODEL = 'gemini-1.5-flash'

/**
 * Validate the request, call Gemini with the response shape constrained to JSON,
 * and return validated wellness support. Throws HttpError for misconfiguration /
 * bad input / upstream issues — the client treats any non-200 as a cue to use its
 * local fallback.
 */
export async function generateSupport(rawBody: unknown): Promise<SupportResult> {
  const parsed = SupportRequestSchema.safeParse(rawBody)
  if (!parsed.success) {
    throw new HttpError(400, 'Invalid request.')
  }
  const req = parsed.data

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    // Misconfiguration — surface as unavailable so the client falls back gracefully.
    throw new HttpError(503, 'Support service is not configured.')
  }

  const crisis = detectCrisis(req.latestReflection)
  const genAI = new GoogleGenerativeAI(apiKey)

  try {
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL ?? DEFAULT_MODEL,
      systemInstruction: buildSystemPrompt(crisis),
    })

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: buildUserPrompt(req) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    })

    const rawText = result.response.text().trim()
    const support = JSON.parse(rawText)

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
