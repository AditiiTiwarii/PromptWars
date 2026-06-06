import { describe, it, expect } from 'vitest'
import {
  SupportRequestSchema,
  parseSupport,
} from '../lib/supportSchema'

describe('support schema validation', () => {
  describe('SupportRequestSchema', () => {
    it('validates a correct request payload', () => {
      const valid = {
        examType: 'jee',
        daysToExam: 30,
        recentMoods: [3, 4, 2],
        avgMood: 3,
        trend: 'steady',
        streak: 3,
        topTriggers: ['Lack of sleep'],
        recentEmotions: ['Anxious'],
        latestReflection: 'Some thoughts',
        entryCount: 5,
      }
      const parsed = SupportRequestSchema.safeParse(valid)
      expect(parsed.success).toBe(true)
    })

    it('rejects invalid exam types', () => {
      const invalid = {
        examType: 'invalid-exam',
        daysToExam: 30,
        recentMoods: [3],
        avgMood: 3,
        trend: 'steady',
        streak: 3,
        topTriggers: [],
        recentEmotions: [],
        latestReflection: '',
        entryCount: 5,
      }
      const parsed = SupportRequestSchema.safeParse(invalid)
      expect(parsed.success).toBe(false)
    })

    it('rejects mood scores outside [1, 5] range', () => {
      const invalid = {
        examType: 'gate',
        daysToExam: 30,
        recentMoods: [6], // invalid: max is 5
        avgMood: 3,
        trend: 'steady',
        streak: 3,
        topTriggers: [],
        recentEmotions: [],
        latestReflection: '',
        entryCount: 5,
      }
      const parsed = SupportRequestSchema.safeParse(invalid)
      expect(parsed.success).toBe(false)
    })
  })

  describe('WellnessSupportSchema & parseSupport', () => {
    it('successfully parses a valid wellness support object', () => {
      const validSupport = {
        affirmation: 'You are doing great.',
        insights: ['Insight 1'],
        strategies: [
          {
            title: 'Strategy 1',
            why: 'Because it helps',
            steps: ['Step 1', 'Step 2'],
          },
        ],
        encouragement: 'Keep going.',
      }

      const parsed = parseSupport(validSupport)
      expect(parsed).not.toBeNull()
      expect(parsed?.affirmation).toBe('You are doing great.')
      expect(parsed?.strategies[0].steps).toEqual(['Step 1', 'Step 2'])
    })

    it('returns null for an invalid support structure', () => {
      const invalidSupport = {
        affirmation: 'Lacking other keys',
      }
      const parsed = parseSupport(invalidSupport)
      expect(parsed).toBeNull()
    })
  })
})
