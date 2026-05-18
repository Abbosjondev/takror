import { useMemo } from 'react'
import { Flame, Snowflake } from 'lucide-react'
import { addDays, format, startOfDay, subDays } from 'date-fns'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DailyReviewStat, ItemWithState, ReviewLog, Settings, Space } from '@shared/types'
import { Heatmap } from '@renderer/components/Heatmap'
import { computeStreak } from '@renderer/utils/streak'

interface StatsPageProps {
  dailyStats: DailyReviewStat[]
  reviewLogs: ReviewLog[]
  items: ItemWithState[]
  spaces: Space[]
  settings: Settings
}

function sumStats(stats: DailyReviewStat[]) {
  return stats.reduce(
    (acc, stat) => ({
      count: acc.count + stat.count,
      minutes: acc.minutes + stat.minutes,
    }),
    { count: 0, minutes: 0 },
  )
}

/**
 * Statistics page with streak, heatmap, and retention chart.
 */
export function StatsPage({ dailyStats, reviewLogs, items, spaces, settings }: StatsPageProps) {
  const today = startOfDay(new Date())
  const weekStart = subDays(today, 6)
  const monthStart = subDays(today, 29)

  const todayStats = dailyStats.filter((stat) => stat.date === format(today, 'yyyy-MM-dd'))
  const yesterdayStats = dailyStats.filter(
    (stat) => stat.date === format(subDays(today, 1), 'yyyy-MM-dd'),
  )
  const weekStats = dailyStats.filter((stat) => stat.date >= format(weekStart, 'yyyy-MM-dd'))
  const monthStats = dailyStats.filter((stat) => stat.date >= format(monthStart, 'yyyy-MM-dd'))

  const todaySummary = sumStats(todayStats)
  const yesterdaySummary = sumStats(yesterdayStats)
  const weekSummary = sumStats(weekStats)
  const monthSummary = sumStats(monthStats)

  const { streak, frozen } = computeStreak(reviewLogs, today, settings.streakFreeze)

  const last30Days = useMemo(() => {
    const map = new Map(dailyStats.map((stat) => [stat.date, stat]))
    return Array.from({ length: 30 }, (_, index) => {
      const date = format(addDays(monthStart, index), 'yyyy-MM-dd')
      const stat = map.get(date)
      return {
        date,
        retention: stat ? Math.round(stat.retentionRate * 100) : 0,
      }
    })
  }, [dailyStats, monthStart])

  const perSpace = useMemo(() => {
    return spaces.map((space) => {
      const itemsInSpace = items.filter((item) => item.spaceId === space.id)
      const mastered = itemsInSpace.filter((item) => item.status === 'mastered').length
      const total = itemsInSpace.length
      const reviewedLogs = reviewLogs.filter((log) =>
        itemsInSpace.some((item) => item.id === log.itemId),
      )
      const retention = reviewedLogs.length
        ? reviewedLogs.filter((log) => log.rating >= 3).length / reviewedLogs.length
        : 0
      const weekLogs = reviewedLogs.filter((log) => log.reviewedAt >= weekStart.getTime())
      const counts = new Map<number, number>()
      weekLogs.forEach((log) => {
        counts.set(log.itemId, (counts.get(log.itemId) ?? 0) + 1)
      })
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
      const topItem = itemsInSpace.find((value) => value.id === top?.[0])

      return {
        space,
        mastered,
        total,
        retention,
        mostReviewed: topItem ? `${topItem.title} (${top?.[1] ?? 0})` : '-',
      }
    })
  }, [items, reviewLogs, spaces, weekStart])

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-accent-subtle text-accent">
            {frozen ? <Snowflake className="h-6 w-6" /> : <Flame className="h-6 w-6" />}
          </div>
          <div>
            <p className="text-xs text-text-muted">Streak</p>
            <p className="text-2xl font-semibold">{streak} kun</p>
            {frozen && <p className="text-xs text-text-muted">Streak muzlagan</p>}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Yillik faollik</h3>
        <div className="mt-4">
          <Heatmap stats={dailyStats} />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Bugun" value={`${todaySummary.count} ta`} sub={`${todaySummary.minutes} daqiqa`} />
        <SummaryCard title="Kecha" value={`${yesterdaySummary.count} ta`} sub="" />
        <SummaryCard title="Bu hafta" value={`${weekSummary.count} ta`} sub={`${weekSummary.minutes} daqiqa`} />
        <SummaryCard title="Bu oy" value={`${monthSummary.count} ta`} sub={`${monthSummary.minutes} daqiqa`} />
      </div>

      <div className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Retention trend (30 kun)</h3>
        <div className="mt-4 h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={last30Days}>
              <XAxis dataKey="date" hide />
              <YAxis domain={[0, 100]} hide />
              <Tooltip formatter={(value: number) => `${value}%`} />
              <Line type="monotone" dataKey="retention" stroke="var(--accent)" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-bg-primary p-6 shadow-card">
        <h3 className="text-sm font-semibold">Per-space progress</h3>
        <div className="mt-4 space-y-4">
          {perSpace.map((entry) => {
            const percent = entry.total > 0 ? Math.round((entry.mastered / entry.total) * 100) : 0
            return (
              <div key={entry.space.id} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>{entry.space.name}</span>
                  <span>{entry.mastered}/{entry.total}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-bg-tertiary">
                  <div
                    className="h-2 rounded-full bg-accent"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="text-xs text-text-muted">
                  Retention: {Math.round(entry.retention * 100)}% - Most reviewed: {entry.mostReviewed}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function SummaryCard({ title, value, sub }: { title: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-border bg-bg-primary p-4 shadow-card">
      <p className="text-xs text-text-muted">{title}</p>
      <p className="text-lg font-semibold">{value}</p>
      {sub && <p className="text-xs text-text-muted">{sub}</p>}
    </div>
  )
}
