import { CheckCircle2, Clock, Flame, TrendingUp } from 'lucide-react'

interface DailySummaryProps {
  streak: number
  doneCount: number
  totalCount: number
  remainingMinutes: number
  retentionRate?: number | null
}

/**
 * Summary bar with daily metrics.
 */
export function DailySummary({
  streak,
  doneCount,
  totalCount,
  remainingMinutes,
  retentionRate,
}: DailySummaryProps) {
  const retentionLabel = retentionRate !== null && retentionRate !== undefined
    ? `${Math.round(retentionRate * 100)}%`
    : '-'

  return (
    <div className="grid gap-3 rounded-lg border border-border bg-bg-primary p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <Flame className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs text-text-muted">Streak</p>
          <p className="text-lg font-semibold">{streak} kun</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs text-text-muted">Bugun yakunlandi</p>
          <p className="text-lg font-semibold">
            {doneCount}/{totalCount}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <Clock className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs text-text-muted">Qolgan vaqt</p>
          <p className="text-lg font-semibold">{remainingMinutes} min</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <TrendingUp className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs text-text-muted">Retention</p>
          <p className="text-lg font-semibold">{retentionLabel}</p>
        </div>
      </div>
    </div>
  )
}
