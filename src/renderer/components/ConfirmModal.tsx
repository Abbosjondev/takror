import { Modal } from './Modal'

interface ConfirmModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  onCancel: () => void
  onConfirm: () => void
}

/**
 * Confirmation dialog for destructive actions.
 */
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} width="max-w-md">
      <div className="space-y-4">
        <p className="text-sm text-text-secondary">{description}</p>
        <div className="flex justify-end gap-2">
          <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={onCancel}>
            Bekor qilish
          </button>
          <button
            className="rounded-md bg-priority-p1 px-4 py-2 text-sm font-medium text-white"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
