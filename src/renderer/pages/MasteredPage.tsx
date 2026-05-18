import { format } from 'date-fns'
import type { ItemWithState, Space } from '@shared/types'
import { EmptyState } from '@renderer/components/EmptyState'

interface MasteredPageProps {
  items: ItemWithState[]
  spaces: Space[]
  onRestore: (id: number) => void
}

/**
 * Mastered items view.
 */
export function MasteredPage({ items, spaces, onRestore }: MasteredPageProps) {
  const spaceMap = new Map(spaces.map((space) => [space.id, space]))

  if (items.length === 0) {
    return (
      <EmptyState
        title="O'zlashtirilgan mavzular yo'q"
        description="Tayyor bo'lgach, itemlarni o'zlashtirilgan deb belgilang."
      />
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">O'zlashtirilgan</h2>
      <div className="space-y-3">
        {items.map((item) => {
          const space = spaceMap.get(item.spaceId)
          return (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-border bg-bg-primary p-4 shadow-card"
            >
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <div className="mt-1 flex items-center gap-2 text-xs text-text-muted">
                  {space && <span>{space.name}</span>}
                  <span>Mastered: {item.masteredAt ? format(item.masteredAt, 'MMM d, yyyy') : '-'}</span>
                  <span>Next: {format(item.fsrs.dueDate, 'MMM d')}</span>
                </div>
              </div>
              <button
                className="rounded-md border border-border px-3 py-2 text-xs text-text-secondary hover:bg-bg-tertiary"
                onClick={() => onRestore(item.id)}
              >
                Qaytarish
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
