import { IPC_CHANNELS } from '../../shared/ipc'
import type { DeferPayload, ItemFilter, ItemInput, ItemUpdate, ReviewPayload } from '../../shared/ipc'
import {
  createItem,
  deferItems,
  deleteItem,
  getItems,
  logReview,
  markItemMastered,
  resetAllData,
  restoreItem,
  updateItem,
} from '../database/queries'
import { handleIpc } from './handlerUtils'

/**
 * Register IPC handlers for item operations and reviews.
 */
export function registerItemHandlers(): void {
  handleIpc(IPC_CHANNELS.itemsGet, (filter?: ItemFilter) => getItems(filter))
  handleIpc(IPC_CHANNELS.itemsCreate, (input: ItemInput) => createItem(input))
  handleIpc(IPC_CHANNELS.itemsUpdate, (input: ItemUpdate) => updateItem(input))
  handleIpc(IPC_CHANNELS.itemsDelete, (id: number) => deleteItem(id))
  handleIpc(IPC_CHANNELS.itemsMaster, (id: number) => markItemMastered(id))
  handleIpc(IPC_CHANNELS.itemsRestore, (id: number) => restoreItem(id))
  handleIpc(IPC_CHANNELS.itemsDefer, (payload: DeferPayload) =>
    deferItems(payload.itemIds, payload.newDueDate),
  )
  handleIpc(IPC_CHANNELS.reviewsLog, (payload: ReviewPayload) => logReview(payload))
  handleIpc(IPC_CHANNELS.dataReset, () => resetAllData())
}
