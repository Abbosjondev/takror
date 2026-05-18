import type { IpcResult } from '@shared/ipc'

/**
 * Unwrap IPC results and throw on structured errors.
 */
export async function unwrapIpc<T>(promise: Promise<IpcResult<T>>): Promise<T> {
  const result = await promise
  if (!result.ok) {
    throw new Error(result.error.message)
  }
  return result.data
}
