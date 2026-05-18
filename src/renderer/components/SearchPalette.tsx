import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search } from 'lucide-react'
import type { ItemWithState, Space } from '@shared/types'
import { format } from 'date-fns'

interface SearchPaletteProps {
  open: boolean
  items: ItemWithState[]
  spaces: Space[]
  onClose: () => void
  onSelect: (item: ItemWithState) => void
}

function fuzzyMatch(source: string, query: string): boolean {
  return source.toLowerCase().includes(query.toLowerCase())
}

/**
 * Command-palette style search.
 */
export function SearchPalette({ open, items, spaces, onClose, onSelect }: SearchPaletteProps) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) {
      setQuery('')
    }
  }, [open])

  const results = useMemo(() => {
    if (!query) {
      return items.slice(0, 8)
    }
    return items.filter((item) => fuzzyMatch(item.title, query)).slice(0, 20)
  }, [items, query])

  const spaceMap = useMemo(
    () => new Map(spaces.map((space) => [space.id, space])),
    [spaces],
  )

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="mt-20 w-full max-w-xl rounded-lg bg-bg-primary p-4 shadow-modal"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-2 rounded-md border border-border bg-bg-secondary px-3 py-2">
              <Search className="h-4 w-4 text-text-muted" />
              <input
                className="w-full bg-transparent text-sm outline-none"
                placeholder="Qidirish..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoFocus
              />
            </div>

            <div className="mt-3 max-h-72 overflow-y-auto">
              {results.length === 0 && (
                <p className="px-3 py-4 text-sm text-text-muted">Hech narsa topilmadi</p>
              )}
              {results.map((item) => {
                const space = spaceMap.get(item.spaceId)
                return (
                  <button
                    key={item.id}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-bg-tertiary"
                    onClick={() => {
                      onSelect(item)
                      onClose()
                    }}
                  >
                    <div>
                      <p className="font-medium text-text-primary">{item.title}</p>
                      {space && (
                        <span className="text-xs text-text-muted">{space.name}</span>
                      )}
                    </div>
                    <span className="text-xs text-text-muted">
                      {format(new Date(item.fsrs.dueDate), 'MMM d')}
                    </span>
                  </button>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
