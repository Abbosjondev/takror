import { create } from 'zustand'
import type { DailyReviewStat, ReviewLog } from '@shared/types'
import { unwrapIpc } from '@renderer/utils/ipc'

interface StatsState {
  dailyStats: DailyReviewStat[]
  reviewLogs: ReviewLog[]
  load: (range: { start: number; end: number }) => Promise<void>
}

export const useStatsStore = create<StatsState>((set) => ({
  dailyStats: [],
  reviewLogs: [],
  load: async (range) => {
    const [dailyStats, reviewLogs] = await Promise.all([
      unwrapIpc(window.takror.getDailyStats(range)),
      unwrapIpc(window.takror.getReviewLogs(range)),
    ])
    set({ dailyStats, reviewLogs })
  },
}))
