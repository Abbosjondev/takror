import type {
  AppInfo,
  DailyReviewStat,
  ItemStatus,
  ItemWithState,
  Rating,
  ReviewLog,
  Settings,
  Space,
  TakrorExport,
} from './types'
import type { FsrsState } from './types'

export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; code?: string } }

export const IPC_CHANNELS = {
  appInfo: 'app:info',
  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update',
  spacesGet: 'spaces:get',
  spacesCreate: 'spaces:create',
  spacesUpdate: 'spaces:update',
  spacesDelete: 'spaces:delete',
  itemsGet: 'items:get',
  itemsCreate: 'items:create',
  itemsUpdate: 'items:update',
  itemsDelete: 'items:delete',
  itemsMaster: 'items:master',
  itemsRestore: 'items:restore',
  itemsDefer: 'items:defer',
  reviewsLog: 'reviews:log',
  reviewsRange: 'reviews:range',
  statsDaily: 'stats:daily',
  importPick: 'import:pick',
  importFromPath: 'import:from-path',
  importApply: 'import:apply',
  exportSpace: 'export:space',
  dataReset: 'data:reset',
  openDbFolder: 'db:open-folder',
} as const

export interface SpaceInput {
  name: string
  color: string
  icon: string
  activeDays: number[]
  sortOrder?: number
}

export interface SpaceUpdate {
  id: number
  name: string
  color: string
  icon: string
  activeDays: number[]
  sortOrder: number
}

export interface ItemInput {
  spaceId: number
  title: string
  description?: string | null
  priority: number
  estimatedMinutes?: number | null
}

export interface ItemUpdate {
  id: number
  spaceId: number
  title: string
  description?: string | null
  priority: number
  estimatedMinutes?: number | null
  status: ItemStatus
}

export interface ItemFilter {
  spaceId?: number | null
  status?: ItemStatus
}

export interface ReviewPayload {
  itemId: number
  rating: Rating
  scheduledDays: number
  elapsedDays: number
  state: FsrsState
}

export interface DeferPayload {
  itemIds: number[]
  newDueDate: number
}

export interface ImportApplyPayload {
  data: TakrorExport
  mode: 'merge' | 'rename'
  newName?: string
}

export interface TakrorIpc {
  getAppInfo: () => Promise<IpcResult<AppInfo>>
  getSettings: () => Promise<IpcResult<Settings>>
  updateSettings: (updates: Partial<Settings>) => Promise<IpcResult<Settings>>
  getSpaces: () => Promise<IpcResult<Space[]>>
  createSpace: (input: SpaceInput) => Promise<IpcResult<Space>>
  updateSpace: (input: SpaceUpdate) => Promise<IpcResult<Space>>
  deleteSpace: (id: number) => Promise<IpcResult<void>>
  getItems: (filter?: ItemFilter) => Promise<IpcResult<ItemWithState[]>>
  createItem: (input: ItemInput) => Promise<IpcResult<ItemWithState>>
  updateItem: (input: ItemUpdate) => Promise<IpcResult<ItemWithState>>
  deleteItem: (id: number) => Promise<IpcResult<void>>
  markItemMastered: (id: number) => Promise<IpcResult<ItemWithState>>
  restoreItem: (id: number) => Promise<IpcResult<ItemWithState>>
  deferItems: (payload: DeferPayload) => Promise<IpcResult<void>>
  logReview: (payload: ReviewPayload) => Promise<IpcResult<void>>
  getReviewLogs: (range: { start: number; end: number }) => Promise<IpcResult<ReviewLog[]>>
  getDailyStats: (range: { start: number; end: number }) => Promise<IpcResult<DailyReviewStat[]>>
  exportSpace: (spaceId: number) => Promise<IpcResult<{ filePath: string }>>
  pickImportFile: () => Promise<IpcResult<{ filePath: string; data: TakrorExport }>>
  importFromPath: (filePath: string) => Promise<IpcResult<{ filePath: string; data: TakrorExport }>>
  applyImport: (payload: ImportApplyPayload) => Promise<IpcResult<{ imported: number; spaceId: number }>>
  resetAllData: () => Promise<IpcResult<void>>
  openDatabaseFolder: () => Promise<IpcResult<void>>
}
