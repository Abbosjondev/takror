import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Space } from '@shared/types'
import { Modal } from './Modal'
import { ICON_OPTIONS, iconMap } from '@renderer/utils/icons'

const PRESET_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899']

interface SpaceModalProps {
  open: boolean
  onClose: () => void
  onSave: (payload: { name: string; color: string; icon: string; activeDays: number[] }) => void
  editing?: Space | null
}

const weekdays = [
  { label: 'Du', value: 1 },
  { label: 'Se', value: 2 },
  { label: 'Ch', value: 3 },
  { label: 'Pa', value: 4 },
  { label: 'Ju', value: 5 },
  { label: 'Sh', value: 6 },
  { label: 'Ya', value: 7 },
]

/**
 * Modal for creating or editing spaces.
 */
export function SpaceModal({ open, onClose, onSave, editing }: SpaceModalProps) {
  const [name, setName] = useState(editing?.name ?? '')
  const [color, setColor] = useState(editing?.color ?? PRESET_COLORS[4])
  const [icon, setIcon] = useState(editing?.icon ?? 'Book')
  const [activeDays, setActiveDays] = useState<number[]>(editing?.activeDays ?? [1, 2, 3, 4, 5])
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) {
      return
    }
    setName(editing?.name ?? '')
    setColor(editing?.color ?? PRESET_COLORS[4])
    setIcon(editing?.icon ?? 'Book')
    setActiveDays(editing?.activeDays ?? [1, 2, 3, 4, 5])
    setQuery('')
  }, [editing, open])

  const filteredIcons = useMemo(() => {
    return ICON_OPTIONS.filter((name) => name.toLowerCase().includes(query.toLowerCase()))
  }, [query])

  const toggleDay = (value: number) => {
    setActiveDays((days) =>
      days.includes(value) ? days.filter((day) => day !== value) : [...days, value],
    )
  }

  const handleSave = useCallback(() => {
    onSave({ name, color, icon, activeDays })
    onClose()
  }, [activeDays, color, icon, name, onClose, onSave])

  useEffect(() => {
    if (!open) {
      return
    }
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleSave, onClose, open])

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Space tahrirlash' : 'Yangi Space'} width="max-w-2xl">
      <div className="space-y-5">
        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Nomi</label>
          <input
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Space nomi"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Rang</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                className={`h-8 w-8 rounded-full border-2 ${
                  preset === color ? 'border-text-primary' : 'border-transparent'
                }`}
                style={{ backgroundColor: preset }}
                onClick={() => setColor(preset)}
              />
            ))}
            <input
              className="h-8 w-16 rounded-md border border-border bg-bg-secondary px-2 text-xs"
              value={color}
              onChange={(event) => setColor(event.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Icon</label>
          <input
            className="mt-2 w-full rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ikonani qidirish"
          />
          <div className="mt-3 grid max-h-40 grid-cols-6 gap-2 overflow-y-auto">
            {filteredIcons.map((iconName) => {
              const Icon = iconMap[iconName]
              const selected = iconName === icon
              return (
                <button
                  key={iconName}
                  className={`flex h-10 items-center justify-center rounded-md border ${
                    selected ? 'border-accent bg-accent-subtle text-accent' : 'border-border'
                  }`}
                  onClick={() => setIcon(iconName)}
                >
                  <Icon className="h-5 w-5" />
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-text-muted">Faol kunlar</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {weekdays.map((day) => (
              <button
                key={day.value}
                className={`rounded-md border px-3 py-2 text-xs ${
                  activeDays.includes(day.value)
                    ? 'border-accent bg-accent-subtle text-accent'
                    : 'border-border text-text-secondary'
                }`}
                onClick={() => toggleDay(day.value)}
              >
                {day.label}
              </button>
            ))}
          </div>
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
