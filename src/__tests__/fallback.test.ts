import { describe, it, expect } from 'vitest'
import { generateFallbackSupport } from '../lib/fallback'
import type { SupportRequest } from '../lib/supportSchema'

const baseRequest = (overrides: Partial<SupportRequest> = {}): SupportRequest => ({
  examType: 'other',
  daysToExam: null,
  recentMoods: [3],
  avgMood: 3,
  trend: 'steady',
  streak: 0,
  topTriggers: [],
  recentEmotions: [],
  latestReflection: '',
  entryCount: 1,
  ...overrides,
})

describe('fallback support', () => {
  it('generates calming affirmation for low mood', () => {
    const req = baseRequest({ avgMood: 1.5 })
    const support = generateFallbackSupport(req)
    expect(support.affirmation).toContain('genuinely hard')
  })

  it('acknowledges upward trend in affirmation', () => {
    const req = baseRequest({ trend: 'up', avgMood: 3.5 })
    const support = generateFallbackSupport(req)
    expect(support.affirmation).toContain('lifting lately')
  })

  it('selects backlog strategy for backlog triggers', () => {
    const req = baseRequest({ topTriggers: ['Syllabus backlog'] })
    const support = generateFallbackSupport(req)
    const strategyTitles = support.strategies.map((s) => s.title)
    expect(strategyTitles).toContain('Shrink the backlog')
  })

  it('selects sleep strategy for sleep triggers', () => {
    const req = baseRequest({ topTriggers: ['Lack of sleep'] })
    const support = generateFallbackSupport(req)
    const strategyTitles = support.strategies.map((s) => s.title)
    expect(strategyTitles).toContain('Protect your sleep')
  })

  it('incorporates streak in encouragement when applicable', () => {
    const req = baseRequest({ streak: 5, examType: 'neet' })
    const support = generateFallbackSupport(req)
    expect(support.encouragement).toContain('5-day check-in streak')
  })

  it('incorporates final stretch encouragement if exam is soon', () => {
    const req = baseRequest({ daysToExam: 5, examType: 'upsc' })
    const support = generateFallbackSupport(req)
    expect(support.encouragement).toContain('final stretch toward UPSC')
  })
})
