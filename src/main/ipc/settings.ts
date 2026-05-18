import Store from 'electron-store'
import { IPC_CHANNELS } from '../../shared/ipc'
import type { Settings } from '../../shared/types'
import { handleIpc } from './handlerUtils'

function normalizeSettings(settings: Settings): Settings {
  const retention = Math.min(Math.max(settings.requestedRetention, 0.8), 0.95)
  return {
    ...settings,
    dailyLimitMinutes: Math.min(Math.max(settings.dailyLimitMinutes, 30), 120),
    requestedRetention: retention,
  }
}

/**
 * Register IPC handlers for settings read/write.
 */
export function registerSettingsHandlers(store: Store<Settings>): void {
  handleIpc(IPC_CHANNELS.settingsGet, () => normalizeSettings(store.store))

  handleIpc(IPC_CHANNELS.settingsUpdate, (updates: Partial<Settings>) => {
    const merged = normalizeSettings({ ...store.store, ...updates })
    store.store = merged
    return merged
  })
}
