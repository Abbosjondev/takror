import { IPC_CHANNELS } from '../../shared/ipc'
import type { SpaceInput, SpaceUpdate } from '../../shared/ipc'
import { createSpace, deleteSpace, getSpaces, updateSpace } from '../database/queries'
import { handleIpc } from './handlerUtils'

/**
 * Register IPC handlers for space CRUD operations.
 */
export function registerSpaceHandlers(): void {
  handleIpc(IPC_CHANNELS.spacesGet, () => getSpaces())
  handleIpc(IPC_CHANNELS.spacesCreate, (input: SpaceInput) => createSpace(input))
  handleIpc(IPC_CHANNELS.spacesUpdate, (input: SpaceUpdate) => updateSpace(input))
  handleIpc(IPC_CHANNELS.spacesDelete, (id: number) => deleteSpace(id))
}
