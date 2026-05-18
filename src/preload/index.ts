import { contextBridge, ipcRenderer } from 'electron'
import type { TakrorIpc } from '../shared/ipc'
import { IPC_CHANNELS } from '../shared/ipc'

const api: TakrorIpc = {
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.appInfo),
  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.settingsGet),
  updateSettings: (updates) => ipcRenderer.invoke(IPC_CHANNELS.settingsUpdate, updates),
  getSpaces: () => ipcRenderer.invoke(IPC_CHANNELS.spacesGet),
  createSpace: (input) => ipcRenderer.invoke(IPC_CHANNELS.spacesCreate, input),
  updateSpace: (input) => ipcRenderer.invoke(IPC_CHANNELS.spacesUpdate, input),
  deleteSpace: (id) => ipcRenderer.invoke(IPC_CHANNELS.spacesDelete, id),
  getItems: (filter) => ipcRenderer.invoke(IPC_CHANNELS.itemsGet, filter),
  createItem: (input) => ipcRenderer.invoke(IPC_CHANNELS.itemsCreate, input),
  updateItem: (input) => ipcRenderer.invoke(IPC_CHANNELS.itemsUpdate, input),
  deleteItem: (id) => ipcRenderer.invoke(IPC_CHANNELS.itemsDelete, id),
  markItemMastered: (id) => ipcRenderer.invoke(IPC_CHANNELS.itemsMaster, id),
  restoreItem: (id) => ipcRenderer.invoke(IPC_CHANNELS.itemsRestore, id),
  deferItems: (payload) => ipcRenderer.invoke(IPC_CHANNELS.itemsDefer, payload),
  logReview: (payload) => ipcRenderer.invoke(IPC_CHANNELS.reviewsLog, payload),
  getReviewLogs: (range) => ipcRenderer.invoke(IPC_CHANNELS.reviewsRange, range),
  getDailyStats: (range) => ipcRenderer.invoke(IPC_CHANNELS.statsDaily, range),
  exportSpace: (spaceId) => ipcRenderer.invoke(IPC_CHANNELS.exportSpace, spaceId),
  pickImportFile: () => ipcRenderer.invoke(IPC_CHANNELS.importPick),
  importFromPath: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.importFromPath, filePath),
  applyImport: (payload) => ipcRenderer.invoke(IPC_CHANNELS.importApply, payload),
  resetAllData: () => ipcRenderer.invoke(IPC_CHANNELS.dataReset),
  openDatabaseFolder: () => ipcRenderer.invoke(IPC_CHANNELS.openDbFolder),
}

contextBridge.exposeInMainWorld('takror', api)
