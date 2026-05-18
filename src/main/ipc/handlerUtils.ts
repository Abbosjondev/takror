import { ipcMain } from 'electron'
import type { IpcResult } from '../../shared/ipc'

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Unknown error'
}

/**
 * Register a safe IPC handler with structured error responses.
 */
export function handleIpc<Args extends unknown[], Result>(
  channel: string,
  handler: (...args: Args) => Promise<Result> | Result,
): void {
  ipcMain.handle(channel, async (_event, ...args: Args): Promise<IpcResult<Result>> => {
    try {
      const data = await handler(...args)
      return { ok: true, data }
    } catch (error) {
      return { ok: false, error: { message: toErrorMessage(error) } }
    }
  })
}
