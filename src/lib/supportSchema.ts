import { z } from 'zod'
import {
  EXAM_TYPE_IDS,
  MOOD_MAX,
  MOOD_MIN,
  REFLECTION_MAX,
} from '../shared/domain'

/**
 * A compact, privacy-preserving summary of the student's recent check-ins. The
 * client computes this from local data; the server validates it (bounds mirror
 * the shared domain so a tampered client cannot widen them) and turns it into a
 * model prompt. Raw history never leaves the browser — only this aggregate.
 */
export const SupportRequestSchema = z.object({
  examType: z.enum(EXAM_TYPE_IDS as [string, ...string[]]),
  daysToExam: z.number().int().min(0).max(3650).nullable(),
  /** Recent mood scores, oldest → newest (max ~14). */
  recentMoods: z.array(z.number().int().min(MOOD_MIN).max(MOOD_MAX)).max(31),
  avgMood: z.number().min(MOOD_MIN).max(MOOD_MAX),
  trend: z.enum(['up', 'down', 'steady']),
  streak: z.number().int().min(0).max(3650),
  topTriggers: z.array(z.string().max(60)).max(12),
  recentEmotions: z.array(z.string().max(40)).max(12),
  latestReflection: z.string().max(REFLECTION_MAX),
  entryCount: z.number().int().min(1).max(100000),
})

export type SupportRequest = z.infer<typeof SupportRequestSchema>

/**
 * The shape of the AI wellness response. Defined once and shared by the server
 * (which constrains the model to emit exactly this via structured outputs) and
 * the client (which re-validates before rendering — defence in depth).
 */
export const StrategySchema = z.object({
  title: z.string(),
  /** A short rationale for why this helps. */
  why: z.string(),
  /** 1–4 concrete, doable steps. */
  steps: z.array(z.string()),
})

export const WellnessSupportSchema = z.object({
  /** A short, warm, validating opener. */
  affirmation: z.string(),
  /** 1–3 gentle observations drawn from the student's recent check-ins. */
  insights: z.array(z.string()),
  /** 2–3 practical coping strategies tailored to the situation. */
  strategies: z.array(StrategySchema),
  /** A brief, forward-looking note of encouragement. */
  encouragement: z.string(),
})

export type Strategy = z.infer<typeof StrategySchema>
export type WellnessSupport = z.infer<typeof WellnessSupportSchema>

/** Safe-parse model/transport JSON into a validated WellnessSupport, or null. */
export function parseSupport(data: unknown): WellnessSupport | null {
  const result = WellnessSupportSchema.safeParse(data)
  return result.success ? result.data : null
}
