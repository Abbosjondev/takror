import { useEffect } from 'react'
import type { Theme } from '@shared/types'

/**
 * Apply the selected theme to the document.
 */
export function useTheme(theme: Theme): void {
  useEffect(() => {
    const root = document.documentElement

    const applyTheme = (value: 'light' | 'dark') => {
      root.setAttribute('data-theme', value)
    }

    if (theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)')
      applyTheme(media.matches ? 'dark' : 'light')
      const listener = (event: MediaQueryListEvent) => {
        applyTheme(event.matches ? 'dark' : 'light')
      }
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    }

    applyTheme(theme)
    return undefined
  }, [theme])
}
