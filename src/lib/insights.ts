import type { CheckIn } from '../shared/domain'
import type { SupportRequest } from './supportSchema'

const DAY_MS = 24 * 60 * 60 * 1000

export type Trend = 'up' | 'down' | 'steady'

export interface TriggerCount {
  name: string
  count: number
}

export interface MoodPoint {
  ts: number
  mood: number
}

export interface Insights {
  count: number
  avgMood: number
  trend: Trend
  streak: number
  lowMoodDays: number
  topTriggers: TriggerCount[]
  moodSeries: MoodPoint[]
}

function byTsAsc(a: CheckIn, b: CheckIn): number {
  return a.ts - b.ts
}

function dayKey(ts: number): number {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function averageMood(entries: CheckIn[]): number {
  if (entries.length === 0) return 0
  const sum = entries.reduce((acc, e) => acc + e.mood, 0)
  return round1(sum / entries.length)
}

/** Compare the recent half of the series with the older half. */
export function moodTrend(entries: CheckIn[]): Trend {
  if (entries.length < 4) return 'steady'
  const sorted = [...entries].sort(byTsAsc)
  const mid = Math.floor(sorted.length / 2)
  const older = sorted.slice(0, mid)
  const recent = sorted.slice(mid)
  const diff = averageMood(recent) - averageMood(older)
  if (diff >= 0.4) return 'up'
  if (diff <= -0.4) return 'down'
  return 'steady'
}

/** Consecutive calendar days (ending at the most recent check-in) with a check-in. */
export function currentStreak(entries: CheckIn[]): number {
  if (entries.length === 0) return 0
  const days = [...new Set(entries.map((e) => dayKey(e.ts)))].sort((a, b) => b - a)
  let streak = 1
  for (let i = 1; i < days.length; i++) {
    if (days[i - 1] - days[i] === DAY_MS) streak++
    else break
  }
  return streak
}

export function topTriggers(entries: CheckIn[], sinceDays = 14, limit = 5): TriggerCount[] {
  const cutoff = Date.now() - sinceDays * DAY_MS
  const counts = new Map<string, number>()
  for (const e of entries) {
    if (e.ts < cutoff) continue
    for (const t of e.triggers) counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export function buildInsights(entries: CheckIn[]): Insights {
  const sorted = [...entries].sort(byTsAsc)
  return {
    count: entries.length,
    avgMood: averageMood(entries),
    trend: moodTrend(entries),
    streak: currentStreak(entries),
    lowMoodDays: entries.filter((e) => e.mood <= 2).length,
    topTriggers: topTriggers(entries),
    moodSeries: sorted.slice(-14).map((e) => ({ ts: e.ts, mood: e.mood })),
  }
}

/**
 * Build the compact, privacy-preserving summary sent to the wellness-support
 * endpoint. Raw entries never leave the browser — only this aggregate does.
 */
export function buildSupportRequest(entries: CheckIn[]): SupportRequest {
  const sorted = [...entries].sort(byTsAsc)
  const latest = sorted[sorted.length - 1]
  const recent = sorted.slice(-14)
  const recentMoods = recent.map((e) => e.mood)
  const avg = recentMoods.length ? averageMood(recent) : latest.mood

  const recentEmotions = [...new Set(sorted.slice(-5).flatMap((e) => e.emotions))].slice(0, 8)

  return {
    examType: latest.examType,
    daysToExam: latest.daysToExam,
    recentMoods,
    avgMood: Math.min(5, Math.max(1, avg)),
    trend: moodTrend(entries),
    streak: currentStreak(entries),
    topTriggers: topTriggers(entries).map((t) => t.name),
    recentEmotions,
    latestReflection: latest.reflection,
    entryCount: entries.length,
  }
}
