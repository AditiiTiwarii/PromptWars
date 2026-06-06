import type { SupportRequest, Strategy, WellnessSupport } from './supportSchema'

/**
 * Deterministic, rule-based wellness support. Used when the AI endpoint is
 * unavailable (no API key, offline, upstream error) so the experience never
 * breaks — the student always gets something useful and safe.
 */

const STRATEGY_LIBRARY: Record<string, Strategy> = {
  breathing: {
    title: 'Box breathing reset',
    why: 'Slow, even breathing calms the stress response in a couple of minutes.',
    steps: [
      'Breathe in for 4 counts',
      'Hold for 4 counts',
      'Breathe out for 4 counts',
      'Hold for 4 — repeat 4 times',
    ],
  },
  backlog: {
    title: 'Shrink the backlog',
    why: 'A huge syllabus feels lighter when broken into one small, named next step.',
    steps: [
      'Pick the single most important topic for today',
      'Set a 25-minute timer and study just that',
      'Tick it off and take a 5-minute break',
    ],
  },
  comparison: {
    title: 'Step off the comparison treadmill',
    why: 'Everyone’s prep timeline is different; comparison steals focus from your own progress.',
    steps: [
      'Mute or unfollow accounts that spike your anxiety',
      'Write down one thing you improved this week',
      'Measure yourself against yesterday, not your peers',
    ],
  },
  sleep: {
    title: 'Protect your sleep',
    why: 'Sleep is when memory consolidates — late cramming often costs more than it adds.',
    steps: [
      'Set a fixed wind-down time tonight',
      'Keep the phone out of reach for the last 30 minutes',
      'Aim for 7–8 hours; a rested brain recalls more',
    ],
  },
  result: {
    title: 'Name the worry, then park it',
    why: 'Writing a worry down reduces its grip and frees attention for what you control.',
    steps: [
      'Write the exact result you’re afraid of',
      'List one thing you can do today regardless of it',
      'Decide to revisit the worry only at a set time',
    ],
  },
  selfdoubt: {
    title: 'Collect the evidence',
    why: 'Self-doubt ignores your wins; a quick evidence list rebalances it.',
    steps: [
      'List 3 problems or topics you’ve already cracked',
      'Re-read them when the “I can’t” thought shows up',
      'Add one new win to the list each day',
    ],
  },
  grounding: {
    title: '5-4-3-2-1 grounding',
    why: 'Anchoring in your senses pulls you out of a spiral of anxious thoughts.',
    steps: [
      'Name 5 things you can see',
      '4 you can touch, 3 you can hear',
      '2 you can smell, 1 you can taste',
    ],
  },
  movement: {
    title: 'Move for ten minutes',
    why: 'A short walk or stretch lowers tension and resets your focus.',
    steps: [
      'Step away from the desk',
      'Walk or stretch for 10 minutes — no phone',
      'Notice how your body feels when you sit back down',
    ],
  },
}

function pickStrategies(req: SupportRequest): Strategy[] {
  const chosen: Strategy[] = []
  const add = (key: string) => {
    const s = STRATEGY_LIBRARY[key]
    if (s && !chosen.includes(s)) chosen.push(s)
  }

  const triggers = req.topTriggers.join(' ').toLowerCase()
  if (triggers.includes('backlog') || triggers.includes('time')) add('backlog')
  if (triggers.includes('comparison') || triggers.includes('social')) add('comparison')
  if (triggers.includes('sleep')) add('sleep')
  if (triggers.includes('result') || triggers.includes('failure')) add('result')
  if (triggers.includes('self-doubt') || triggers.includes('doubt')) add('selfdoubt')

  // Mood-based defaults so we always have 2–3 strategies.
  if (req.avgMood <= 2.5) {
    add('grounding')
    add('breathing')
  }
  add('breathing')
  add('movement')

  return chosen.slice(0, 3)
}

function affirmationFor(req: SupportRequest): string {
  if (req.avgMood <= 2) {
    return 'This stretch sounds genuinely hard, and it takes real courage to keep checking in. You’re not alone in this.'
  }
  if (req.trend === 'up') {
    return 'Your mood has been lifting lately — that’s worth noticing and being proud of.'
  }
  if (req.avgMood >= 4) {
    return 'You’re carrying the pressure well right now. Keep doing what’s working for you.'
  }
  return 'Showing up to reflect on how you’re doing is a real strength. Let’s build on it.'
}

function encouragementFor(req: SupportRequest): string {
  const exam = req.examType === 'other' ? 'your goal' : req.examType.toUpperCase()
  if (req.daysToExam != null && req.daysToExam <= 14) {
    return `The final stretch toward ${exam} is intense, but you’ve already put in the work. Steady, kind effort beats panic — one day at a time.`
  }
  if (req.streak >= 3) {
    return `A ${req.streak}-day check-in streak shows real self-awareness. That habit will carry you through ${exam}.`
  }
  return `Preparing for ${exam} is a marathon, not a sprint. Be as patient with yourself as you’d be with a friend.`
}

export function generateFallbackSupport(req: SupportRequest): WellnessSupport {
  const insights: string[] = []

  if (req.trend === 'down') {
    insights.push('Your mood has dipped over your recent check-ins — a sign to be gentler with yourself this week.')
  } else if (req.trend === 'up') {
    insights.push('Your mood has been trending upward recently. Whatever you’re doing, it’s helping.')
  } else {
    insights.push('Your mood has been fairly steady lately.')
  }

  if (req.topTriggers.length > 0) {
    insights.push(`“${req.topTriggers[0]}” keeps coming up as a stressor — it may be worth tackling directly.`)
  }
  if (req.recentEmotions.length > 0) {
    insights.push(`You’ve been feeling ${req.recentEmotions.slice(0, 3).join(', ').toLowerCase()} recently.`)
  }

  return {
    affirmation: affirmationFor(req),
    insights: insights.slice(0, 3),
    strategies: pickStrategies(req),
    encouragement: encouragementFor(req),
  }
}
