import { differenceInCalendarDays } from 'date-fns'
import type { FsrsState, Rating } from '@shared/types'

export const DEFAULT_WEIGHTS = [
  0.4072, 1.1829, 3.1262, 15.4722, 7.2102, 0.5316, 1.0651, 0.0589,
  1.533, 0.1544, 1.007, 1.9395, 0.11, 0.29, 2.27, 0.25, 2.9898, 0.51, 0.43,
]

export const DECAY = -0.5
export const FACTOR = Math.pow(0.9, 1 / DECAY) - 1

const PRIORITY_MULTIPLIERS: Record<number, number> = {
  1: 0.7,
  2: 0.85,
  3: 1,
  4: 1.2,
}

const DAY_MS = 24 * 60 * 60 * 1000

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Compute retrievability $R$ using the FSRS forgetting curve.
 */
export function forgettingCurve(elapsedDays: number, stability: number): number {
  if (stability <= 0) {
    return 0
  }
  return Math.pow(1 + (FACTOR * elapsedDays) / stability, DECAY)
}

/**
 * Initialize difficulty for a new card based on the first rating.
 */
export function initDifficulty(rating: Rating, weights = DEFAULT_WEIGHTS): number {
  const base = weights[0] + weights[1] * (rating - 3)
  return clamp(base, 1, 10)
}

/**
 * Initialize stability for a new card based on the first rating.
 */
export function initStability(rating: Rating, weights = DEFAULT_WEIGHTS): number {
  const base = weights[2] * Math.exp(weights[3] * (rating - 1)) + weights[4]
  return Math.max(0.1, base)
}

/**
 * Update difficulty after a review.
 */
export function nextDifficulty(d: number, rating: Rating, weights = DEFAULT_WEIGHTS): number {
  const meanReversion = weights[6] * (weights[7] - d)
  const ratingShift = weights[5] * (rating - 3)
  return clamp(d + meanReversion + ratingShift, 1, 10)
}

/**
 * Stability update for short-term (relearning) reviews.
 */
export function shortTermStabilityIncrease(
  d: number,
  s: number,
  r: number,
  rating: Rating,
  weights = DEFAULT_WEIGHTS,
): number {
  const hardPenalty = rating === 2 ? weights[15] : 1
  const easyBonus = rating === 4 ? weights[16] : 1
  const lapsePenalty = rating === 1 ? weights[17] * Math.exp(weights[18] * (1 - r)) : 1

  const growth =
    1 +
    Math.exp(weights[8]) *
      (11 - d) *
      Math.pow(s, -weights[9]) *
      (Math.exp((1 - r) * weights[10]) - 1)

  return Math.max(0.1, s * growth * hardPenalty * easyBonus * lapsePenalty)
}

/**
 * Stability update for long-term reviews.
 */
export function longTermStabilityIncrease(
  d: number,
  s: number,
  r: number,
  rating: Rating,
  weights = DEFAULT_WEIGHTS,
): number {
  const hardPenalty = rating === 2 ? weights[15] : 1
  const easyBonus = rating === 4 ? weights[16] : 1

  const growth =
    1 +
    Math.exp(weights[11]) *
      (11 - d) *
      Math.pow(s, -weights[12]) *
      (Math.exp((1 - r) * weights[13]) - 1)

  return Math.max(0.1, s * growth * hardPenalty * easyBonus + weights[14])
}

/**
 * Calculate the next review interval in days for the requested retention.
 */
export function nextInterval(stability: number, requestedRetention: number): number {
  const retention = Math.min(Math.max(requestedRetention, 0.8), 0.95)
  const interval = (stability / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1)
  return Math.max(1, Math.round(interval))
}

export interface ScheduleInput {
  card: FsrsState
  rating: Rating
  now: number
  priority: number
  requestedRetention: number
}

export interface ScheduleResult {
  nextState: FsrsState
  scheduledDays: number
  elapsedDays: number
}

/**
 * Schedule a card with FSRS-6 and priority multipliers.
 */
export function scheduleCard({
  card,
  rating,
  now,
  priority,
  requestedRetention,
}: ScheduleInput): ScheduleResult {
  const lastReviewed = card.lastReviewedAt ?? now
  const elapsedDays = Math.max(
    0,
    differenceInCalendarDays(new Date(now), new Date(lastReviewed)),
  )
  const r = forgettingCurve(elapsedDays, card.stability)

  const isNew = card.reviewCount === 0 && card.state === 'new'
  const nextD = isNew ? initDifficulty(rating) : nextDifficulty(card.difficulty, rating)
  const nextS = isNew
    ? initStability(rating)
    : rating === 1
      ? shortTermStabilityIncrease(nextD, card.stability, r, rating)
      : longTermStabilityIncrease(nextD, card.stability, r, rating)

  const fsrsInterval = rating === 1 ? 0 : nextInterval(nextS, requestedRetention)
  const multiplier = PRIORITY_MULTIPLIERS[priority] ?? 1
  const finalInterval = rating === 1 ? 0 : Math.max(1, Math.round(fsrsInterval * multiplier))

  const dueDate = now + finalInterval * DAY_MS
  const nextState = rating === 1 ? (isNew ? 'learning' : 'relearning') : 'review'

  return {
    scheduledDays: finalInterval,
    elapsedDays,
    nextState: {
      itemId: card.itemId,
      difficulty: nextD,
      stability: nextS,
      retrievability: 1,
      dueDate,
      lastReviewedAt: now,
      reviewCount: card.reviewCount + 1,
      state: nextState,
    },
  }
}
