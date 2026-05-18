import { CheckCircle2, X, XCircle } from 'lucide-react'

export interface ToastMessage {
  id: string
  message: string
  variant: 'success' | 'error'
}

interface ToastProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

/**
 * Toast notifications stack.
 */
export function Toast({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) {
    return null
  }

  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col gap-2 px-4">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg-primary px-4 py-3 shadow-card"
        >
          <div className="flex items-center gap-2 text-sm">
            {toast.variant === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-accent" />
            ) : (
              <XCircle className="h-4 w-4 text-priority-p1" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            className="text-text-muted hover:text-text-primary"
            onClick={() => onDismiss(toast.id)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
