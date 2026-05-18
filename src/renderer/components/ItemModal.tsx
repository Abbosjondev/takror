import { useCallback, useEffect, useState } from 'react'
import type { ItemWithState, Space } from '@shared/types'
import type { ItemInput, ItemUpdate } from '@shared/ipc'
import { Modal } from './Modal'

const priorities = [
  { value: 1, label: 'P1 Shoshilinch', color: 'bg-priority-p1' },
  { value: 2, label: 'P2 Yuqori', color: 'bg-priority-p2' },
  { value: 3, label: "P3 O'rta", color: 'bg-priority-p3' },
  { value: 4, label: 'P4 Past', color: 'bg-priority-p4' },
]

const timeOptions = [5, 15, 30, 45, 60]

interface ItemModalProps {
  open: boolean
  onClose: () => void
  spaces: Space[]
  editing?: ItemWithState | null
  onCreate: (input: ItemInput) => void
  onUpdate: (input: ItemUpdate) => void
}

/**
 * Modal for adding or editing items.
 */
export function ItemModal({ open, onClose, spaces, editing, onCreate, onUpdate }: ItemModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState(3)
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | null>(15)
  const [spaceId, setSpaceId] = useState<number | null>(spaces[0]?.id ?? null)

  useEffect(() => {
    if (editing) {
      setTitle(editing.title)
      setDescription(editing.description ?? '')
      setPriority(editing.priority)
      setEstimatedMinutes(editing.estimatedMinutes ?? 15)
      setSpaceId(editing.spaceId)
    } else if (open) {
      setTitle('')
      setDescription('')
      setPriority(3)
      setEstimatedMinutes(15)
      setSpaceId(spaces[0]?.id ?? null)
    }
  }, [editing, open, spaces])

  useEffect(() => {
    if (!editing && spaces.length > 0) {
      setSpaceId(spaces[0].id)
    }
  }, [editing, spaces])

  const handleSave = useCallback(() => {
    if (!title.trim() || !spaceId) {
      return
    }

    if (editing) {
      onUpdate({
        id: editing.id,
        spaceId,
        title,
        description: description || null,
        priority,
        estimatedMinutes,
        status: editing.status,
      })
    } else {
      onCreate({
        spaceId,
        title,
        description: description || null,
        priority,
        estimatedMinutes,
      })
    }
    onClose()
  }, [description, editing, onClose, onCreate, onUpdate, priority, spaceId, title, estimatedMinutes])

  useEffect(() => {
    if (!open) {
      return
    }
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key === 'Enter' && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleSave, onClose, open])

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Item tahrirlash' : 'Yangi item'}>
      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Sarlavha</label>
          <input
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Mavzu nomi"
            autoFocus
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Izoh</label>
          <textarea
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Qayerdan, qancha, qachon o'qidingiz..."
            rows={3}
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Priority</label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {priorities.map((option) => (
              <button
                key={option.value}
                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                  priority === option.value
                    ? 'border-accent bg-accent-subtle text-text-primary'
                    : 'border-border text-text-secondary'
                }`}
                onClick={() => setPriority(option.value)}
              >
                <span className={`h-2 w-2 rounded-full ${option.color}`} />
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Vaqt</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {timeOptions.map((option) => (
              <button
                key={option}
                className={`rounded-md border px-3 py-2 text-xs ${
                  estimatedMinutes === option
                    ? 'border-accent bg-accent-subtle text-accent'
                    : 'border-border text-text-secondary'
                }`}
                onClick={() => setEstimatedMinutes(option)}
              >
                {option} min
              </button>
            ))}
            <input
              className="h-9 w-24 rounded-md border border-border bg-bg-secondary px-2 text-xs"
              type="number"
              min={1}
              placeholder="Custom"
              value={estimatedMinutes ?? ''}
              onChange={(event) => setEstimatedMinutes(Number(event.target.value) || null)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Space</label>
          <select
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={spaceId ?? ''}
            onChange={(event) => setSpaceId(Number(event.target.value))}
          >
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2">
          <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={onClose}>
            Bekor qilish
          </button>
          <button
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            onClick={handleSave}
          >
            Saqlash
          </button>
        </div>
      </div>
    </Modal>
  )
}
