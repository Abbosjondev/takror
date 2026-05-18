import { useEffect, useState } from 'react'
import { Modal } from './Modal'

interface ImportResolveModalProps {
  open: boolean
  spaceName: string
  onCancel: () => void
  onMerge: () => void
  onRename: (newName: string) => void
}

/**
 * Resolve import conflicts when a space name already exists.
 */
export function ImportResolveModal({ open, spaceName, onCancel, onMerge, onRename }: ImportResolveModalProps) {
  const [name, setName] = useState(spaceName)

  useEffect(() => {
    setName(spaceName)
  }, [spaceName])

  return (
    <Modal open={open} onClose={onCancel} title="Space nomi mos keldi" width="max-w-md">
      <div className="space-y-4">
        <p className="text-sm text-text-secondary">
          "{spaceName}" nomli space allaqachon bor. Qanday davom etamiz?
        </p>
        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Yangi nom</label>
          <input
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button className="rounded-md border border-border px-3 py-2 text-sm" onClick={onCancel}>
            Bekor qilish
          </button>
          <button
            className="rounded-md border border-border px-3 py-2 text-sm text-text-secondary"
            onClick={onMerge}
          >
            Birlashtirish
          </button>
          <button
            className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            onClick={() => onRename(name)}
          >
            Yangi nom bilan
          </button>
        </div>
      </div>
    </Modal>
  )
}
