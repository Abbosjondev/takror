import type Database from 'better-sqlite3'
import { getDb } from './db'
import type {
  DailyReviewStat,
  FsrsState,
  ItemStatus,
  ItemWithState,
  Rating,
  ReviewLog,
  Space,
} from '../../shared/types'

function sanitizeText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null
  }
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim()
}

function mapSpace(row: any): Space {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    activeDays: JSON.parse(row.active_days),
    createdAt: row.created_at,
    sortOrder: row.sort_order ?? 0,
  }
}

function mapItem(row: any): ItemWithState {
  return {
    id: row.item_id,
    spaceId: row.item_space_id,
    title: row.item_title,
    description: row.item_description ?? null,
    priority: row.item_priority,
    estimatedMinutes: row.item_estimated_minutes ?? null,
    status: row.item_status,
    createdAt: row.item_created_at,
    masteredAt: row.item_mastered_at ?? null,
    fsrs: {
      itemId: row.fsrs_item_id,
      difficulty: row.fsrs_difficulty,
      stability: row.fsrs_stability,
      retrievability: row.fsrs_retrievability,
      dueDate: row.fsrs_due_date,
      lastReviewedAt: row.fsrs_last_reviewed_at ?? null,
      reviewCount: row.fsrs_review_count,
      state: row.fsrs_state,
    },
  }
}

const ITEM_SELECT = `
  SELECT
    items.id AS item_id,
    items.space_id AS item_space_id,
    items.title AS item_title,
    items.description AS item_description,
    items.priority AS item_priority,
    items.estimated_minutes AS item_estimated_minutes,
    items.status AS item_status,
    items.created_at AS item_created_at,
    items.mastered_at AS item_mastered_at,
    fsrs_state.item_id AS fsrs_item_id,
    fsrs_state.difficulty AS fsrs_difficulty,
    fsrs_state.stability AS fsrs_stability,
    fsrs_state.retrievability AS fsrs_retrievability,
    fsrs_state.due_date AS fsrs_due_date,
    fsrs_state.last_reviewed_at AS fsrs_last_reviewed_at,
    fsrs_state.review_count AS fsrs_review_count,
    fsrs_state.state AS fsrs_state
  FROM items
  JOIN fsrs_state ON fsrs_state.item_id = items.id
`

/**
 * Fetch all spaces in sort order.
 */
export function getSpaces(db: Database.Database = getDb()): Space[] {
  const rows = db.prepare('SELECT * FROM spaces ORDER BY sort_order ASC, created_at ASC').all()
  return rows.map(mapSpace)
}

/**
 * Fetch a single space by id.
 */
export function getSpaceById(id: number, db: Database.Database = getDb()): Space | null {
  const row = db.prepare('SELECT * FROM spaces WHERE id = ?').get(id)
  return row ? mapSpace(row) : null
}

/**
 * Create a new space.
 */
export function createSpace(
  input: { name: string; color: string; icon: string; activeDays: number[]; sortOrder?: number },
  db: Database.Database = getDb(),
): Space {
  const now = Date.now()
  const name = sanitizeText(input.name) ?? 'Untitled'
  const color = sanitizeText(input.color) ?? '#3b82f6'
  const icon = sanitizeText(input.icon) ?? 'Book'
  const activeDays = JSON.stringify(input.activeDays)
  const sortOrder = input.sortOrder ?? 0

  const result = db
    .prepare(
      `INSERT INTO spaces (name, color, icon, active_days, created_at, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(name, color, icon, activeDays, now, sortOrder)

  const row = db.prepare('SELECT * FROM spaces WHERE id = ?').get(result.lastInsertRowid)
  return mapSpace(row)
}

/**
 * Update a space.
 */
export function updateSpace(
  input: { id: number; name: string; color: string; icon: string; activeDays: number[]; sortOrder: number },
  db: Database.Database = getDb(),
): Space {
  const name = sanitizeText(input.name) ?? 'Untitled'
  const color = sanitizeText(input.color) ?? '#3b82f6'
  const icon = sanitizeText(input.icon) ?? 'Book'
  const activeDays = JSON.stringify(input.activeDays)

  db.prepare(
    `UPDATE spaces
     SET name = ?, color = ?, icon = ?, active_days = ?, sort_order = ?
     WHERE id = ?`,
  ).run(name, color, icon, activeDays, input.sortOrder, input.id)

  const row = db.prepare('SELECT * FROM spaces WHERE id = ?').get(input.id)
  return mapSpace(row)
}

/**
 * Delete a space and cascade its items.
 */
export function deleteSpace(id: number, db: Database.Database = getDb()): void {
  db.prepare('DELETE FROM spaces WHERE id = ?').run(id)
}

/**
 * Fetch items with FSRS state, filtered by optional space or status.
 */
export function getItems(
  filter: { spaceId?: number | null; status?: ItemStatus } = {},
  db: Database.Database = getDb(),
): ItemWithState[] {
  const clauses: string[] = []
  const params: Array<number | string> = []

  if (filter.spaceId) {
    clauses.push('items.space_id = ?')
    params.push(filter.spaceId)
  }

  if (filter.status) {
    clauses.push('items.status = ?')
    params.push(filter.status)
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
  const rows = db.prepare(`${ITEM_SELECT} ${where} ORDER BY items.created_at DESC`).all(...params)
  return rows.map(mapItem)
}

/**
 * Fetch all items for a given space.
 */
export function getItemsBySpace(spaceId: number, db: Database.Database = getDb()): ItemWithState[] {
  const rows = db
    .prepare(`${ITEM_SELECT} WHERE items.space_id = ? ORDER BY items.created_at DESC`)
    .all(spaceId)
  return rows.map(mapItem)
}

/**
 * Create a new learning item with its FSRS state.
 */
export function createItem(
  input: {
    spaceId: number
    title: string
    description?: string | null
    priority: number
    estimatedMinutes?: number | null
  },
  db: Database.Database = getDb(),
): ItemWithState {
  const now = Date.now()
  const title = sanitizeText(input.title) ?? 'Untitled'
  const description = sanitizeText(input.description ?? null)
  const estimatedMinutes = input.estimatedMinutes ?? null

  const result = db
    .prepare(
      `INSERT INTO items (space_id, title, description, priority, estimated_minutes, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'active', ?)`
    )
    .run(input.spaceId, title, description, input.priority, estimatedMinutes, now)

  const itemId = Number(result.lastInsertRowid)

  db.prepare(
    `INSERT INTO fsrs_state (item_id, difficulty, stability, retrievability, due_date, last_reviewed_at, review_count, state)
     VALUES (?, 5.0, 1.0, 1.0, ?, NULL, 0, 'new')`,
  ).run(itemId, now)

  const row = db.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(itemId)
  return mapItem(row)
}

/**
 * Update an item and return the updated record.
 */
export function updateItem(
  input: {
    id: number
    spaceId: number
    title: string
    description?: string | null
    priority: number
    estimatedMinutes?: number | null
    status: ItemStatus
  },
  db: Database.Database = getDb(),
): ItemWithState {
  const title = sanitizeText(input.title) ?? 'Untitled'
  const description = sanitizeText(input.description ?? null)
  const estimatedMinutes = input.estimatedMinutes ?? null

  db.prepare(
    `UPDATE items
     SET space_id = ?, title = ?, description = ?, priority = ?, estimated_minutes = ?, status = ?
     WHERE id = ?`,
  ).run(
    input.spaceId,
    title,
    description,
    input.priority,
    estimatedMinutes,
    input.status,
    input.id,
  )

  const row = db.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(input.id)
  return mapItem(row)
}

/**
 * Delete an item and its FSRS state.
 */
export function deleteItem(id: number, db: Database.Database = getDb()): void {
  db.prepare('DELETE FROM items WHERE id = ?').run(id)
}

/**
 * Mark an item as mastered.
 */
export function markItemMastered(id: number, db: Database.Database = getDb()): ItemWithState {
  const now = Date.now()
  db.prepare(`UPDATE items SET status = 'mastered', mastered_at = ? WHERE id = ?`).run(now, id)
  const row = db.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(id)
  return mapItem(row)
}

/**
 * Restore a mastered item back to active status.
 */
export function restoreItem(id: number, db: Database.Database = getDb()): ItemWithState {
  db.prepare(`UPDATE items SET status = 'active', mastered_at = NULL WHERE id = ?`).run(id)
  const row = db.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(id)
  return mapItem(row)
}

/**
 * Defer multiple items by updating their next due date.
 */
export function deferItems(
  itemIds: number[],
  newDueDate: number,
  db: Database.Database = getDb(),
): void {
  if (itemIds.length === 0) {
    return
  }
  const placeholders = itemIds.map(() => '?').join(', ')
  db.prepare(`UPDATE fsrs_state SET due_date = ? WHERE item_id IN (${placeholders})`).run(
    newDueDate,
    ...itemIds,
  )
}

/**
 * Persist a review result and update FSRS state.
 */
export function logReview(
  payload: {
    itemId: number
    rating: Rating
    scheduledDays: number
    elapsedDays: number
    state: FsrsState
  },
  db: Database.Database = getDb(),
): void {
  db.prepare(
    `UPDATE fsrs_state
     SET difficulty = ?,
         stability = ?,
         retrievability = ?,
         due_date = ?,
         last_reviewed_at = ?,
         review_count = ?,
         state = ?
     WHERE item_id = ?`,
  ).run(
    payload.state.difficulty,
    payload.state.stability,
    payload.state.retrievability,
    payload.state.dueDate,
    payload.state.lastReviewedAt,
    payload.state.reviewCount,
    payload.state.state,
    payload.itemId,
  )

  db.prepare(
    `INSERT INTO review_logs (item_id, reviewed_at, rating, scheduled_days, elapsed_days, state)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    payload.itemId,
    payload.state.lastReviewedAt ?? Date.now(),
    payload.rating,
    payload.scheduledDays,
    payload.elapsedDays,
    payload.state.state,
  )
}

/**
 * Fetch review logs within a time range.
 */
export function getReviewLogs(
  range: { start: number; end: number },
  db: Database.Database = getDb(),
): ReviewLog[] {
  const rows = db
    .prepare(
      `SELECT id, item_id, reviewed_at, rating, scheduled_days, elapsed_days, state
       FROM review_logs
       WHERE reviewed_at BETWEEN ? AND ?
       ORDER BY reviewed_at DESC`,
    )
    .all(range.start, range.end)

  return rows.map((row: any) => ({
    id: row.id,
    itemId: row.item_id,
    reviewedAt: row.reviewed_at,
    rating: row.rating,
    scheduledDays: row.scheduled_days ?? null,
    elapsedDays: row.elapsed_days ?? null,
    state: row.state,
  }))
}

/**
 * Aggregate daily review stats for a range.
 */
export function getDailyStats(
  range: { start: number; end: number },
  db: Database.Database = getDb(),
): DailyReviewStat[] {
  const rows = db
    .prepare(
      `SELECT
         strftime('%Y-%m-%d', reviewed_at / 1000, 'unixepoch', 'localtime') AS day,
         COUNT(*) AS count,
         SUM(COALESCE(items.estimated_minutes, 0)) AS minutes,
         CAST(SUM(CASE WHEN rating >= 3 THEN 1 ELSE 0 END) AS REAL) / COUNT(*) AS retention
       FROM review_logs
       JOIN items ON items.id = review_logs.item_id
       WHERE reviewed_at BETWEEN ? AND ?
       GROUP BY day
       ORDER BY day ASC`,
    )
    .all(range.start, range.end)

  return rows.map((row: any) => ({
    date: row.day,
    count: row.count,
    minutes: row.minutes ?? 0,
    retentionRate: row.retention ?? 0,
  }))
}

/**
 * Delete all app data from the database.
 */
export function resetAllData(db: Database.Database = getDb()): void {
  db.exec('DELETE FROM review_logs;')
  db.exec('DELETE FROM fsrs_state;')
  db.exec('DELETE FROM items;')
  db.exec('DELETE FROM spaces;')
}
