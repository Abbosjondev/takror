import { differenceInCalendarDays, startOfDay } from 'date-fns'
import type { ItemWithState, RecoveryPlan } from '@shared/types'

const PRIORITY_WEIGHTS: Record<number, number> = {
  1: 4,
  2: 3,
  3: 2,
  4: 1,
}

function estimateMinutes(item: ItemWithState): number {
  return item.estimatedMinutes ?? 5
}

/**
 * Compute a daily recovery plan for overdue items.
 */
export function computeDailyRecoveryPlan(
  today: Date,
  items: ItemWithState[],
  dailyLimitMinutes: number,
): RecoveryPlan {
  const dayStart = startOfDay(today)
  const todayItems: ItemWithState[] = []
  const overdue: Array<{ item: ItemWithState; score: number; daysOverdue: number }> = []

  for (const item of items) {
    const due = startOfDay(new Date(item.fsrs.dueDate))
    const daysOverdue = differenceInCalendarDays(dayStart, due)
    if (daysOverdue > 0) {
      const weight = PRIORITY_WEIGHTS[item.priority] ?? 1
      overdue.push({ item, score: weight * daysOverdue, daysOverdue })
    } else {
      todayItems.push(item)
    }
  }

  overdue.sort((a, b) => b.score - a.score)

  const overdueKept: ItemWithState[] = overdue.map((entry) => entry.item)
  const overdueDeferred: ItemWithState[] = []

  let totalMinutes = todayItems.reduce((sum, item) => sum + estimateMinutes(item), 0)
  totalMinutes += overdueKept.reduce((sum, item) => sum + estimateMinutes(item), 0)

  if (totalMinutes > dailyLimitMinutes) {
    const candidates = overdueKept.filter((item) => item.priority >= 3)
    for (const item of candidates) {
      if (totalMinutes <= dailyLimitMinutes) {
        break
      }
      const minutes = estimateMinutes(item)
      totalMinutes -= minutes
      overdueDeferred.push(item)
    }

    for (const item of overdueDeferred) {
      const index = overdueKept.findIndex((entry) => entry.id === item.id)
      if (index >= 0) {
        overdueKept.splice(index, 1)
      }
    }
  }

  const missedDays = overdue.length
    ? Math.max(...overdue.map((entry) => entry.daysOverdue))
    : 0

  return {
    todayItems,
    overdueKept,
    overdueDeferred,
    totalMinutes,
    missedDays,
  }
}
