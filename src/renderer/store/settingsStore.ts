import { create } from 'zustand'
import type { AppInfo, Settings } from '@shared/types'
import { unwrapIpc } from '@renderer/utils/ipc'

interface SettingsState {
  settings: Settings | null
  appInfo: AppInfo | null
  load: () => Promise<void>
  update: (updates: Partial<Settings>) => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  appInfo: null,
  load: async () => {
    const [settings, appInfo] = await Promise.all([
      unwrapIpc(window.takror.getSettings()),
      unwrapIpc(window.takror.getAppInfo()),
    ])
    set({ settings, appInfo })
  },
  update: async (updates) => {
    const current = get().settings
    if (!current) {
      return
    }
    const settings = await unwrapIpc(window.takror.updateSettings(updates))
    set({ settings })
  },
}))
