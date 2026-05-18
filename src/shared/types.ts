export type Theme = 'light' | 'dark' | 'system'
export type Priority = 1 | 2 | 3 | 4
export type ItemStatus = 'active' | 'mastered'
export type FsrsStateStatus = 'new' | 'learning' | 'review' | 'relearning'
export type Rating = 1 | 2 | 3 | 4

export interface Space {
  id: number
  name: string
  color: string
  icon: string
  activeDays: number[]
  createdAt: number
  sortOrder: number
}

export interface Item {
  id: number
  spaceId: number
  title: string
  description: string | null
  priority: Priority
  estimatedMinutes: number | null
  status: ItemStatus
  createdAt: number
  masteredAt: number | null
}

export interface FsrsState {
  itemId: number
  difficulty: number
  stability: number
  retrievability: number
  dueDate: number
  lastReviewedAt: number | null
  reviewCount: number
  state: FsrsStateStatus
}

export interface ItemWithState extends Item {
  fsrs: FsrsState
}

export interface ReviewLog {
  id: number
  itemId: number
  reviewedAt: number
  rating: Rating
  scheduledDays: number | null
  elapsedDays: number | null
  state: FsrsStateStatus
}

export interface Settings {
  theme: Theme
  defaultSpaceId: number | null
  dailyLimitMinutes: number
  requestedRetention: number
  streakFreeze: boolean
  onboardingComplete: boolean
}

export interface AppInfo {
  appVersion: string
  databasePath: string
}

export interface RecoveryPlan {
  todayItems: ItemWithState[]
  overdueKept: ItemWithState[]
  overdueDeferred: ItemWithState[]
  totalMinutes: number
  missedDays: number
}

export interface DailyReviewStat {
  date: string
  count: number
  minutes: number
  retentionRate: number
}

export interface ExportedSpace {
  name: string
  color: string
  icon: string
  active_days: number[]
}

export interface ExportedFsrsState {
  difficulty: number
  stability: number
  retrievability: number
  due_date: number
  last_reviewed_at: number | null
  review_count: number
  state: FsrsStateStatus
}

export interface ExportedReviewLog {
  reviewed_at: number
  rating: Rating
  scheduled_days: number | null
  elapsed_days: number | null
  state: FsrsStateStatus
}

export interface ExportedItem {
  title: string
  description: string | null
  priority: Priority
  estimated_minutes: number | null
  status: ItemStatus
  fsrs_state: ExportedFsrsState
  review_logs: ExportedReviewLog[]
}

export interface TakrorExport {
  takror_version: string
  exported_at: number
  space: ExportedSpace
  items: ExportedItem[]
}
