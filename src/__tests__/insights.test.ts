import { describe, it, expect } from 'vitest'
import {
  averageMood,
  moodTrend,
  currentStreak,
  topTriggers,
  buildInsights,
  buildSupportRequest,
} from '../lib/insights'
import type { CheckIn } from '../shared/domain'

const baseEntry = (overrides: Partial<CheckIn> = {}): CheckIn => ({
  id: 'test-id',
  ts: Date.now(),
  mood: 3,
  energy: 3,
  emotions: [],
  examType: 'other',
  daysToExam: null,
  triggers: [],
  reflection: '',
  ...overrides,
})

describe('insights', () => {
  describe('averageMood', () => {
    it('returns 0 for empty list', () => {
      expect(averageMood([])).toBe(0)
    })

    it('returns the average rounded to 1 decimal place', () => {
      const entries = [
        baseEntry({ mood: 3 }),
        baseEntry({ mood: 4 }),
        baseEntry({ mood: 4 }),
      ]
      expect(averageMood(entries)).toBe(3.7)
    })
  })

  describe('moodTrend', () => {
    it('returns steady for fewer than 4 entries', () => {
      const entries = [
        baseEntry({ mood: 1 }),
        baseEntry({ mood: 1 }),
        baseEntry({ mood: 1 }),
      ]
      expect(moodTrend(entries)).toBe('steady')
    })

    it('returns up when average mood improves significantly', () => {
      const now = Date.now()
      const entries = [
        baseEntry({ mood: 2, ts: now - 3000 }),
        baseEntry({ mood: 2, ts: now - 2000 }),
        baseEntry({ mood: 4, ts: now - 1000 }),
        baseEntry({ mood: 5, ts: now }),
      ]
      expect(moodTrend(entries)).toBe('up')
    })

    it('returns down when average mood dips significantly', () => {
      const now = Date.now()
      const entries = [
        baseEntry({ mood: 5, ts: now - 3000 }),
        baseEntry({ mood: 5, ts: now - 2000 }),
        baseEntry({ mood: 2, ts: now - 1000 }),
        baseEntry({ mood: 1, ts: now }),
      ]
      expect(moodTrend(entries)).toBe('down')
    })

    it('returns steady when average mood is stable', () => {
      const now = Date.now()
      const entries = [
        baseEntry({ mood: 3, ts: now - 3000 }),
        baseEntry({ mood: 3, ts: now - 2000 }),
        baseEntry({ mood: 3, ts: now - 1000 }),
        baseEntry({ mood: 3, ts: now }),
      ]
      expect(moodTrend(entries)).toBe('steady')
    })
  })

  describe('currentStreak', () => {
    it('returns 0 for empty entries', () => {
      expect(currentStreak([])).toBe(0)
    })

    it('calculates the current streak of consecutive days', () => {
      const today = new Date()
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
      const dayBefore = new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000)
      const gapDay = new Date(today.getTime() - 4 * 24 * 60 * 60 * 1000)

      const entries = [
        baseEntry({ ts: today.getTime() }),
        baseEntry({ ts: yesterday.getTime() }),
        baseEntry({ ts: dayBefore.getTime() }),
        baseEntry({ ts: gapDay.getTime() }),
      ]

      // Ordered today, yesterday, dayBefore -> streak = 3
      expect(currentStreak(entries)).toBe(3)
    })
  })

  describe('topTriggers', () => {
    it('counts and sorts triggers from the last 14 days', () => {
      const now = Date.now()
      const entries = [
        baseEntry({ triggers: ['Lack of sleep', 'Syllabus backlog'], ts: now }),
        baseEntry({ triggers: ['Lack of sleep', 'Parental pressure'], ts: now - 1000 }),
        baseEntry({ triggers: ['Lack of sleep'], ts: now - 2000 }),
        // Old entry out of 14 days window
        baseEntry({ triggers: ['Parental pressure', 'Parental pressure'], ts: now - 15 * 24 * 60 * 60 * 1000 }),
      ]

      const triggers = topTriggers(entries, 14, 5)
      expect(triggers[0]).toEqual({ name: 'Lack of sleep', count: 3 })
      expect(triggers[1]).toEqual({ name: 'Syllabus backlog', count: 1 })
      expect(triggers[2]).toEqual({ name: 'Parental pressure', count: 1 })
    })
  })

  describe('buildInsights', () => {
    it('correctly aggregates entry count, averages, trend, and streak', () => {
      const now = Date.now()
      const entries = [
        baseEntry({ mood: 4, ts: now - 1000, triggers: ['Lack of sleep'] }),
        baseEntry({ mood: 2, ts: now, triggers: ['Lack of sleep', 'Syllabus backlog'] }),
      ]

      const result = buildInsights(entries)
      expect(result.count).toBe(2)
      expect(result.avgMood).toBe(3)
      expect(result.streak).toBe(1)
      expect(result.lowMoodDays).toBe(1)
      expect(result.topTriggers[0]).toEqual({ name: 'Lack of sleep', count: 2 })
    })
  })

  describe('buildSupportRequest', () => {
    it('creates a correct SupportRequest payload from list of check-ins', () => {
      const now = Date.now()
      const entries = [
        baseEntry({ mood: 3, ts: now - 1000, emotions: ['Anxious'], triggers: ['Lack of sleep'] }),
        baseEntry({ mood: 4, ts: now, emotions: ['Calm'], triggers: ['Syllabus backlog'], daysToExam: 10, examType: 'jee', reflection: 'Feeling better' }),
      ]

      const request = buildSupportRequest(entries)
      expect(request.examType).toBe('jee')
      expect(request.daysToExam).toBe(10)
      expect(request.recentMoods).toEqual([3, 4])
      expect(request.avgMood).toBe(3.5)
      expect(request.streak).toBe(1)
      expect(request.topTriggers).toEqual(['Lack of sleep', 'Syllabus backlog'])
      expect(request.recentEmotions).toEqual(['Anxious', 'Calm'])
      expect(request.latestReflection).toBe('Feeling better')
    })
  })
})
