import { AlertTriangle, X } from 'lucide-react'

interface OverdueBannerProps {
  missedCount: number
  addedCount: number
  deferredCount: number
  onDismiss: () => void
}

/**
 * Banner for overdue recovery messaging.
 */
export function OverdueBanner({ missedCount, addedCount, deferredCount, onDismiss }: OverdueBannerProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-border bg-bg-tertiary px-4 py-3 text-sm text-text-primary">
      <div className="flex gap-3">
        <span className="mt-0.5 text-accent">
          <AlertTriangle className="h-4 w-4" />
        </span>
        <p>
          Kecha {missedCount} ta takrorni o'tkazib yubording - bugun {addedCount} ta qo'shildi.
          {deferredCount > 0 ? ` ${deferredCount} tasi ertaga qoldirildi.` : ''}
        </p>
      </div>
      <button className="text-text-muted hover:text-text-primary" onClick={onDismiss}>
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
