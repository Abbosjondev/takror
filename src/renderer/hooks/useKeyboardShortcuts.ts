import { useEffect } from 'react'
import type { Space } from '@shared/types'

interface ShortcutHandlers {
  onNewItem: () => void
  onSearch: () => void
  onSettings: () => void
  onEscape: () => void
  onSwitchSpace: (spaceId: number | null) => void
  spaces: Space[]
}

/**
 * Register global keyboard shortcuts.
 */
export function useKeyboardShortcuts({
  onNewItem,
  onSearch,
  onSettings,
  onEscape,
  onSwitchSpace,
  spaces,
}: ShortcutHandlers): void {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        onNewItem()
        return
      }
      if (event.ctrlKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onSearch()
        return
      }
      if (event.ctrlKey && event.key === ',') {
        event.preventDefault()
        onSettings()
        return
      }
      if (event.key === 'Escape') {
        onEscape()
        return
      }
      if (event.ctrlKey && ['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault()
        const index = Number(event.key) - 1
        const target = spaces[index]
        if (target) {
          onSwitchSpace(target.id)
        }
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onEscape, onNewItem, onSearch, onSettings, onSwitchSpace, spaces])
}
