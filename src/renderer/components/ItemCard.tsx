import { useState } from 'react'
import { ChevronDown, ChevronUp, Clock } from 'lucide-react'
import type { ItemWithState, Space } from '@shared/types'
import { formatDueStatus, formatMinutes } from '@renderer/utils/format'

interface ItemCardProps {
  item: ItemWithState
  space?: Space
  onReview: (item: ItemWithState) => void
  onEdit: (item: ItemWithState) => void
  onMaster: (item: ItemWithState) => void
}

const priorityBorder: Record<number, string> = {
  1: 'border-priority-p1',
  2: 'border-priority-p2',
  3: 'border-priority-p3',
  4: 'border-priority-p4',
}

/**
 * Task card for a single review item.
 */
export function ItemCard({ item, space, onReview, onEdit, onMaster }: ItemCardProps) {
  const [expanded, setExpanded] = useState(false)
  const due = formatDueStatus(item.fsrs.dueDate)

  return (
    <div
      className={`flex flex-col gap-3 rounded-lg border border-border bg-bg-primary p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-md ${
        priorityBorder[item.priority] ?? 'border-priority-p3'
      } border-l-4`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-1 items-start gap-3">
          <button
            className="mt-1 h-4 w-4 rounded-full border border-border"
            onClick={() => onReview(item)}
          />
          <div>
          <h3 className="text-sm font-semibold text-text-primary">{item.title}</h3>
          {space && (
            <span
              className="mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs"
              style={{ backgroundColor: `${space.color}22`, color: space.color }}
            >
              {space.name}
            </span>
          )}
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-text-secondary">
          <span className="flex items-center gap-1 rounded-full border border-border px-2 py-1">
            <Clock className="h-3 w-3" />
            {formatMinutes(item.estimatedMinutes)}
          </span>
          <span className={`rounded-full px-2 py-1 ${due.overdue ? 'text-priority-p1' : ''}`}>
            {due.label}
          </span>
          <button
            className="rounded-full p-1 text-text-muted hover:bg-bg-tertiary"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && item.description && (
        <p className="text-sm text-text-secondary">{item.description}</p>
      )}

      <div className="flex items-center justify-between">
        <button
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          onClick={() => onReview(item)}
        >
          Takrorladim
        </button>
        <div className="flex items-center gap-2">
          <button
            className="rounded-md border border-border px-3 py-2 text-xs text-text-secondary hover:bg-bg-tertiary"
            onClick={() => onEdit(item)}
          >
            Tahrirlash
          </button>
          <button
            className="rounded-md border border-border px-3 py-2 text-xs text-text-secondary hover:bg-bg-tertiary"
            onClick={() => onMaster(item)}
          >
            O'zlashtirildi
          </button>
        </div>
      </div>
    </div>
  )
}
