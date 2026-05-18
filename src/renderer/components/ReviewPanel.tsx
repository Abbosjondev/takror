import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import type { ItemWithState, Rating } from '@shared/types'

interface ReviewPanelProps {
  item: ItemWithState | null
  open: boolean
  onClose: () => void
  onRate: (rating: Rating) => void
}

const ratingButtons: Array<{ rating: Rating; label: string; color: string }> = [
  { rating: 1, label: 'Qiyin', color: 'bg-priority-p1' },
  { rating: 2, label: "Biroz qiyin, qayta o'rganish kerak", color: 'bg-priority-p2' },
  { rating: 3, label: 'Yaxshi', color: 'bg-priority-p3' },
  { rating: 4, label: "Juda zo'r!", color: 'bg-accent' },
]

/**
 * Review modal for rating a completed item.
 */
export function ReviewPanel({ item, open, onClose, onRate }: ReviewPanelProps) {
  const [celebrate, setCelebrate] = useState(false)

  useEffect(() => {
    if (!open) {
      setCelebrate(false)
    }
  }, [open])

  if (!item) {
    return null
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="relative w-full max-w-xl rounded-lg bg-bg-primary p-6 shadow-modal"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
          >
            <button
              className="absolute right-4 top-4 rounded-md p-1 text-text-muted hover:bg-bg-tertiary"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Qanday o'tdi?</p>
              <h2 className="text-lg font-semibold text-text-primary">{item.title}</h2>
              {item.description && <p className="text-sm text-text-secondary">{item.description}</p>}
            </div>

            <div className="mt-6 grid gap-3">
              {ratingButtons.map((button) => (
                <button
                  key={button.rating}
                  className={`flex w-full items-center justify-between rounded-md px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 ${button.color}`}
                  onClick={() => {
                    if (button.rating === 4) {
                      setCelebrate(true)
                    }
                    onRate(button.rating)
                  }}
                >
                  {button.label}
                  {button.rating === 4 && <Sparkles className="h-4 w-4" />}
                </button>
              ))}
            </div>

            {celebrate && (
              <motion.div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1.1 }}
                exit={{ opacity: 0 }}
              >
                <div className="flex items-center gap-2 rounded-full bg-accent-subtle px-4 py-2 text-accent">
                  <Sparkles className="h-5 w-5" />
                  <span className="text-sm font-semibold">Ajoyib!</span>
                </div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
