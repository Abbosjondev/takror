import { addDays, endOfWeek, format, startOfDay, startOfWeek, subDays } from 'date-fns'
import { useEffect, useRef } from 'react'
import type { DailyReviewStat } from '@shared/types'

interface HeatmapProps {
  stats: DailyReviewStat[]
}

function intensity(count: number): number {
  if (count >= 8) return 4
  if (count >= 5) return 3
  if (count >= 3) return 2
  if (count >= 1) return 1
  return 0
}

/**
 * GitHub-style heatmap for review activity.
 */
export function Heatmap({ stats }: HeatmapProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const today = startOfDay(new Date())
  const start = startOfWeek(subDays(today, 364), { weekStartsOn: 1 })
  const end = endOfWeek(today, { weekStartsOn: 1 })

  const statsMap = new Map(stats.map((stat) => [stat.date, stat]))

  const days: Date[] = []
  for (let day = start; day <= end; day = addDays(day, 1)) {
    days.push(day)
  }

  useEffect(() => {
    if (!scrollRef.current) {
      return
    }
    scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
  }, [])

  return (
    <div className="overflow-x-auto" ref={scrollRef}>
      <div className="grid grid-flow-col grid-rows-7 gap-1">
        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd')
          const count = statsMap.get(key)?.count ?? 0
          const level = intensity(count)
          return (
            <div
              key={key}
              title={`${format(day, 'MMM d, yyyy')}: ${count} ta takror qilindi`}
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: `var(--heat-${level})` }}
            />
          )
        })}
      </div>
    </div>
  )
}
