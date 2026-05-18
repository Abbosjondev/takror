import { CalendarDays, ChevronDown, Settings } from 'lucide-react'
import type { Space } from '@shared/types'
import { formatHeaderDate } from '@renderer/utils/format'

interface HeaderBarProps {
  today: Date
  spaces: Space[]
  activeSpaceId: number | null
  onSelectSpace: (id: number | null) => void
  onOpenSettings: () => void
}

/**
 * Top header bar for the Today view.
 */
export function HeaderBar({
  today,
  spaces,
  activeSpaceId,
  onSelectSpace,
  onOpenSettings,
}: HeaderBarProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-bg-primary px-5 py-4 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-text-muted">Bugun</p>
          <p className="text-sm font-semibold">Takror</p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm font-medium text-text-secondary">
        <CalendarDays className="h-4 w-4" />
        <span>{formatHeaderDate(today)}</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <select
            className="appearance-none rounded-md border border-border bg-bg-secondary px-3 py-2 pr-8 text-sm text-text-primary shadow-sm"
            value={activeSpaceId ?? 'all'}
            onChange={(event) => {
              const value = event.target.value
              onSelectSpace(value === 'all' ? null : Number(value))
            }}
          >
            <option value="all">Barcha</option>
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-2.5 h-4 w-4 text-text-muted" />
        </div>
        <button
          className="rounded-md border border-border bg-bg-secondary p-2 text-text-secondary hover:bg-bg-tertiary"
          onClick={onOpenSettings}
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
