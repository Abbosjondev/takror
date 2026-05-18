import { app, shell } from 'electron'
import type Store from 'electron-store'
import { IPC_CHANNELS } from '../../shared/ipc'
import type { Settings } from '../../shared/types'
import { handleIpc } from './handlerUtils'
import { registerImportExportHandlers } from './importExport'
import { registerItemHandlers } from './items'
import { registerSettingsHandlers } from './settings'
import { registerSpaceHandlers } from './spaces'
import { registerStatsHandlers } from './stats'

export interface IpcDeps {
  settingsStore: Store<Settings>
  databasePath: string
}

/**
 * Register all IPC handlers for the main process.
 */
export function registerIpcHandlers(deps: IpcDeps): void {
  handleIpc(IPC_CHANNELS.appInfo, () => ({
    appVersion: app.getVersion(),
    databasePath: deps.databasePath,
  }))

  handleIpc(IPC_CHANNELS.openDbFolder, () => {
    shell.showItemInFolder(deps.databasePath)
  })

  registerSettingsHandlers(deps.settingsStore)
  registerSpaceHandlers()
  registerItemHandlers()
  registerStatsHandlers()
  registerImportExportHandlers()
}
