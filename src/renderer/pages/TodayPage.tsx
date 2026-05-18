import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { VariableSizeList } from 'react-window'
import { endOfDay, startOfDay, addDays } from 'date-fns'
import type { ItemWithState, Settings, Space } from '@shared/types'
import { HeaderBar } from '@renderer/components/HeaderBar'
import { DailySummary } from '@renderer/components/DailySummary'
import { ItemCard } from '@renderer/components/ItemCard'
import { OverdueBanner } from '@renderer/components/OverdueBanner'
import { EmptyState } from '@renderer/components/EmptyState'
import { computeDailyRecoveryPlan } from '@renderer/utils/recovery'
import { FilterPanel, type FilterState } from '@renderer/components/FilterPanel'
import { useItemsStore } from '@renderer/store/itemsStore'
import { useStatsStore } from '@renderer/store/statsStore'
import { computeStreak } from '@renderer/utils/streak'
import { formatMinutes } from '@renderer/utils/format'

interface TodayPageProps {
  items: ItemWithState[]
  spaces: Space[]
  settings: Settings
  activeSpaceId: number | null
  onSelectSpace: (id: number | null) => void
  onOpenSettings: () => void
  onReview: (item: ItemWithState) => void
  onEdit: (item: ItemWithState) => void
  onMaster: (item: ItemWithState) => void
}

const defaultFilter: FilterState = {
  spaceIds: [],
  priorities: [],
  status: null,
  sort: 'due',
}

/**
 * Today view with daily tasks and recovery plan.
 */
export function TodayPage({
  items,
  spaces,
  settings,
  activeSpaceId,
  onSelectSpace,
  onOpenSettings,
  onReview,
  onEdit,
  onMaster,
}: TodayPageProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, setFilters] = useState<FilterState>(defaultFilter)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  const completedIds = useItemsStore((state) => state.completedIds)
  const deferItems = useItemsStore((state) => state.defer)
  const reviewLogs = useStatsStore((state) => state.reviewLogs)

  const today = new Date()
  const todayStart = startOfDay(today)
  const todayEnd = endOfDay(today)

  const activeItems = useMemo(() => {
    return items.filter((item) =>
      item.status === 'active' || item.fsrs.dueDate <= todayEnd.getTime(),
    )
  }, [items, todayEnd])

  const activeFilterIds = useMemo(() => {
    return filters.spaceIds.length
      ? filters.spaceIds
      : activeSpaceId
        ? [activeSpaceId]
        : []
  }, [filters.spaceIds, activeSpaceId])

  const filteredItems = useMemo(() => {
    return activeItems.filter((item) => {
      if (filters.status === 'active' && item.status !== 'active') {
        return false
      }
      if (filters.status === 'mastered' && item.status !== 'mastered') {
        return false
      }
      if (activeFilterIds.length > 0 && !activeFilterIds.includes(item.spaceId)) {
        return false
      }
      if (filters.priorities.length > 0 && !filters.priorities.includes(item.priority)) {
        return false
      }
      if (filters.status === 'overdue') {
        return item.fsrs.dueDate < todayStart.getTime()
      }
      return true
    })
  }, [activeItems, filters, todayStart, activeFilterIds])

  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems]
    switch (filters.sort) {
      case 'priority':
        sorted.sort((a, b) => a.priority - b.priority)
        break
      case 'created':
        sorted.sort((a, b) => b.createdAt - a.createdAt)
        break
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title))
        break
      default:
        sorted.sort((a, b) => a.fsrs.dueDate - b.fsrs.dueDate)
        break
    }
    return sorted
  }, [filteredItems, filters.sort])

  const dueItems = sortedItems.filter((item) => item.fsrs.dueDate <= todayEnd.getTime())
  const plan = useMemo(
    () => computeDailyRecoveryPlan(today, dueItems, settings.dailyLimitMinutes),
    [today, dueItems, settings.dailyLimitMinutes],
  )

  useEffect(() => {
    if (plan.overdueDeferred.length === 0) {
      return
    }
    const tomorrow = startOfDay(addDays(today, 1)).getTime()
    deferItems(
      plan.overdueDeferred.map((item) => item.id),
      tomorrow,
    )
  }, [deferItems, plan.overdueDeferred, today])

  const displayItems = [...plan.overdueKept, ...plan.todayItems]

  const completedTodayIds = useMemo(() => {
    const ids = reviewLogs
      .filter((log) => log.reviewedAt >= todayStart.getTime() && log.reviewedAt <= todayEnd.getTime())
      .map((log) => log.itemId)
    return Array.from(new Set([...ids, ...completedIds]))
  }, [reviewLogs, todayStart, todayEnd, completedIds])

  const pendingItems = displayItems.filter((item) => !completedTodayIds.includes(item.id))

  const completedToday = completedTodayIds.length

  const totalCount = pendingItems.length + completedToday
  const remainingMinutes = pendingItems.reduce(
    (sum, item) => sum + (item.estimatedMinutes ?? 5),
    0,
  )

  const todayLogs = reviewLogs.filter(
    (log) => log.reviewedAt >= todayStart.getTime() && log.reviewedAt <= todayEnd.getTime(),
  )
  const retentionRate =
    todayLogs.length > 0
      ? todayLogs.filter((log) => log.rating >= 3).length / todayLogs.length
      : null

  const { streak } = computeStreak(reviewLogs, today, settings.streakFreeze)

  const showBanner = !bannerDismissed && plan.overdueKept.length > 0

  const spaceMap = useMemo(
    () => new Map(spaces.map((space) => [space.id, space])),
    [spaces],
  )

  const grouped = useMemo(() => {
    const groups: Record<number, ItemWithState[]> = { 1: [], 2: [], 3: [], 4: [] }
    for (const item of pendingItems) {
      groups[item.priority]?.push(item)
    }
    return groups
  }, [pendingItems])

  const listData = useMemo(() => {
    const data: Array<{ type: 'header'; priority: number } | { type: 'item'; item: ItemWithState }> = []
    ;([1, 2, 3, 4] as const).forEach((priority) => {
      const items = grouped[priority]
      if (items.length === 0) {
        return
      }
      data.push({ type: 'header', priority })
      items.forEach((item) => data.push({ type: 'item', item }))
    })
    return data
  }, [grouped])

  return (
    <div className="space-y-6">
      <HeaderBar
        today={today}
        spaces={spaces}
        activeSpaceId={activeSpaceId}
        onSelectSpace={onSelectSpace}
        onOpenSettings={onOpenSettings}
      />

      {showBanner && (
        <OverdueBanner
          missedCount={plan.overdueKept.length + plan.overdueDeferred.length}
          addedCount={plan.overdueKept.length + plan.todayItems.length}
          deferredCount={plan.overdueDeferred.length}
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      <DailySummary
        streak={streak}
        doneCount={completedToday}
        totalCount={totalCount}
        remainingMinutes={remainingMinutes}
        retentionRate={retentionRate}
      />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Bugungi reja</h2>
        <button
          className="rounded-md border border-border px-3 py-2 text-xs text-text-secondary hover:bg-bg-tertiary"
          onClick={() => setFiltersOpen((value) => !value)}
        >
          Filter
        </button>
      </div>

      {filtersOpen && (
        <FilterPanel
          spaces={spaces}
          state={filters}
          onChange={setFilters}
        />
      )}

      {(activeFilterIds.length > 0 || filters.priorities.length > 0 || filters.status) && (
        <div className="flex flex-wrap gap-2">
          {activeFilterIds.map((id) => {
            const space = spaces.find((value) => value.id === id)
            if (!space) {
              return null
            }
            return (
              <button
                key={id}
                className="rounded-full border border-border px-3 py-1 text-xs text-text-secondary"
                onClick={() =>
                  setFilters((state) => ({
                    ...state,
                    spaceIds: state.spaceIds.filter((spaceId) => spaceId !== id),
                  }))
                }
              >
                {space.name}
              </button>
            )
          })}
          {filters.priorities.map((priority) => (
            <button
              key={priority}
              className="rounded-full border border-border px-3 py-1 text-xs text-text-secondary"
              onClick={() =>
                setFilters((state) => ({
                  ...state,
                  priorities: state.priorities.filter((value) => value !== priority),
                }))
              }
            >
              P{priority}
            </button>
          ))}
          {filters.status && (
            <button
              className="rounded-full border border-border px-3 py-1 text-xs text-text-secondary"
              onClick={() => setFilters((state) => ({ ...state, status: null }))}
            >
              {filters.status === 'active'
                ? 'Active'
                : filters.status === 'mastered'
                  ? "O'zlashtirilgan"
                  : 'Kechikkan'}
            </button>
          )}
        </div>
      )}

      {pendingItems.length === 0 ? (
        <EmptyState
          title="Bugun hammasi bajarildi"
          description="Biroz dam oling yoki yangi mavzu qo'shing."
        />
      ) : pendingItems.length > 100 ? (
        <VariableSizeList
          height={600}
          itemCount={listData.length}
          itemSize={(index) => (listData[index].type === 'header' ? 44 : 160)}
          width="100%"
        >
          {({ index, style }) => {
            const row = listData[index]
            if (row.type === 'header') {
              return (
                <div style={style} className="flex items-end px-2 text-xs font-semibold uppercase text-text-muted">
                  {priorityLabel(row.priority)}
                </div>
              )
            }
            return (
              <div style={style} className="pr-2">
                <ItemCard
                  item={row.item}
                  space={spaceMap.get(row.item.spaceId)}
                  onReview={onReview}
                  onEdit={onEdit}
                  onMaster={onMaster}
                />
              </div>
            )
          }}
        </VariableSizeList>
      ) : (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((priority) => {
            const items = grouped[priority]
            if (items.length === 0) {
              return null
            }
            return (
              <div key={priority} className="space-y-3">
                <p className="text-xs font-semibold uppercase text-text-muted">
                  {priorityLabel(priority)}
                </p>
                <AnimatePresence>
                  {items.map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -32 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ItemCard
                        item={item}
                        space={spaceMap.get(item.spaceId)}
                        onReview={onReview}
                        onEdit={onEdit}
                        onMaster={onMaster}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      )}

      {completedToday > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase text-text-muted">Bajarilgan</p>
          <div className="space-y-2">
            {completedTodayIds.map((id) => {
              const item = items.find((value) => value.id === id)
              if (!item) {
                return null
              }
              const space = spaceMap.get(item.spaceId)
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-md border border-border bg-bg-primary px-4 py-3 text-sm text-text-muted line-through"
                >
                  <div>
                    <p>{item.title}</p>
                    {space && <span className="text-xs">{space.name}</span>}
                  </div>
                  <span className="text-xs">{formatMinutes(item.estimatedMinutes)}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function priorityLabel(priority: number): string {
  if (priority === 1) return 'Urgent'
  if (priority === 2) return 'High'
  if (priority === 3) return 'Medium'
  return 'Low'
}
