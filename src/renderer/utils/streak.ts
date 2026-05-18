import { format, subDays, startOfDay } from 'date-fns'
import type { ReviewLog } from '@shared/types'

function dayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

/**
 * Compute streak count and frozen state based on review logs.
 */
export function computeStreak(
  logs: ReviewLog[],
  today: Date,
  freezeEnabled: boolean,
): { streak: number; frozen: boolean } {
  const daysWithReviews = new Set(logs.map((log) => dayKey(new Date(log.reviewedAt))))
  const todayKey = dayKey(today)

  if (daysWithReviews.has(todayKey)) {
    let streak = 0
    let cursor = startOfDay(today)
    while (daysWithReviews.has(dayKey(cursor))) {
      streak += 1
      cursor = subDays(cursor, 1)
    }
    return { streak, frozen: false }
  }

  if (!freezeEnabled) {
    return { streak: 0, frozen: false }
  }

  const yesterday = subDays(today, 1)
  const yesterdayKey = dayKey(yesterday)
  if (daysWithReviews.has(yesterdayKey)) {
    let streak = 0
    let cursor = startOfDay(yesterday)
    while (daysWithReviews.has(dayKey(cursor))) {
      streak += 1
      cursor = subDays(cursor, 1)
    }
    return { streak, frozen: true }
  }

  return { streak: 0, frozen: false }
}
