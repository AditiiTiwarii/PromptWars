import { describe, it, expect } from 'vitest'
import { detectCrisis } from '../shared/crisis'

describe('detectCrisis', () => {
  it('returns false for empty, null, or undefined strings', () => {
    expect(detectCrisis('')).toBe(false)
    expect(detectCrisis(null as unknown as string)).toBe(false)
    expect(detectCrisis(undefined as unknown as string)).toBe(false)
  })

  it('returns false for general stress/anxiety expressions', () => {
    expect(detectCrisis('I am super stressed about JEE mains')).toBe(false)
    expect(detectCrisis('Peer comparison makes me anxious but I am trying my best')).toBe(false)
    expect(detectCrisis('Syllabus backlog is overwhelming me')).toBe(false)
    expect(detectCrisis('I had a bad mock test, feeling really low')).toBe(false)
  })

  it('returns true for explicit self-harm or suicidal ideation phrases', () => {
    expect(detectCrisis('sometimes I feel like killing myself')).toBe(true)
    expect(detectCrisis('killing myself')).toBe(true)
    expect(detectCrisis('I want to end my life')).toBe(true)
    expect(detectCrisis('I just want to die')).toBe(true)
    expect(detectCrisis('thoughts of suicide')).toBe(true)
    expect(detectCrisis('feeling suicidal')).toBe(true)
    expect(detectCrisis('resorted to self-harm')).toBe(true)
    expect(detectCrisis('I want to cut myself')).toBe(true)
    expect(detectCrisis('there is no point in living')).toBe(true)
    expect(detectCrisis('I cannot take this anymore, I want to end it all')).toBe(true)
    expect(detectCrisis('I feel I would be better off dead')).toBe(true)
    expect(detectCrisis('I want to give up on life')).toBe(true)
  })
})
