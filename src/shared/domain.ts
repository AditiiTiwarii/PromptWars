/**
 * Single source of truth for MindEase's domain rules — shared by the React app,
 * the wellness-support prompt, and the server's input validation so they can
 * never drift apart.
 */

export const EXAM_TYPES = [
  { id: 'neet', label: 'NEET' },
  { id: 'jee', label: 'JEE' },
  { id: 'cuet', label: 'CUET' },
  { id: 'upsc', label: 'UPSC' },
  { id: 'gate', label: 'GATE' },
  { id: 'boards', label: 'Board exams' },
  { id: 'other', label: 'Other / general' },
] as const

export type ExamTypeId = (typeof EXAM_TYPES)[number]['id']
export const EXAM_TYPE_IDS = EXAM_TYPES.map((e) => e.id) as ExamTypeId[]

/** Mood is a 1–5 scale. Kept qualitative (not a clinical score). */
export const MOODS = [
  { value: 1, emoji: '😖', label: 'Struggling' },
  { value: 2, emoji: '😟', label: 'Low' },
  { value: 3, emoji: '😐', label: 'Okay' },
  { value: 4, emoji: '🙂', label: 'Good' },
  { value: 5, emoji: '😄', label: 'Great' },
] as const

export const MOOD_MIN = 1
export const MOOD_MAX = 5
export const ENERGY_MIN = 1
export const ENERGY_MAX = 5

/** Feelings a student can tag on a check-in. */
export const EMOTIONS = [
  'Anxious',
  'Calm',
  'Overwhelmed',
  'Motivated',
  'Hopeful',
  'Frustrated',
  'Tired',
  'Confident',
  'Lonely',
  'Distracted',
] as const
export type Emotion = (typeof EMOTIONS)[number]

/** Common, exam-season-specific stress triggers. */
export const TRIGGERS = [
  'Mock test / exam',
  'Syllabus backlog',
  'Comparison with peers',
  'Parental pressure',
  'Lack of sleep',
  'Result anxiety',
  'Time management',
  'Self-doubt',
  'Coaching / classes',
  'Health',
  'Social media',
  'Fear of failure',
] as const
export type Trigger = (typeof TRIGGERS)[number]

export const REFLECTION_MAX = 1000

/** One daily (or ad-hoc) wellness check-in. */
export interface CheckIn {
  id: string
  /** Epoch milliseconds when the check-in was recorded. */
  ts: number
  mood: number
  energy: number
  emotions: string[]
  examType: ExamTypeId
  /** Optional self-reported days until the next big exam. */
  daysToExam: number | null
  triggers: string[]
  reflection: string
}
