import { IPC_CHANNELS } from '../../shared/ipc'
import { getDailyStats, getReviewLogs } from '../database/queries'
import { handleIpc } from './handlerUtils'

/**
 * Register IPC handlers for stats queries.
 */
export function registerStatsHandlers(): void {
  handleIpc(IPC_CHANNELS.reviewsRange, (range: { start: number; end: number }) =>
    getReviewLogs(range),
  )
  handleIpc(IPC_CHANNELS.statsDaily, (range: { start: number; end: number }) =>
    getDailyStats(range),
  )
}
