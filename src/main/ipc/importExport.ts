import { dialog } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { IPC_CHANNELS, type ImportApplyPayload } from '../../shared/ipc'
import type { ExportedItem, TakrorExport } from '../../shared/types'
import { getDb } from '../database/db'
import { createSpace, getItemsBySpace, getSpaceById, getSpaces } from '../database/queries'
import { handleIpc } from './handlerUtils'

function validateExport(data: any): data is TakrorExport {
  return (
    data &&
    typeof data.takror_version === 'string' &&
    typeof data.exported_at === 'number' &&
    data.space &&
    typeof data.space.name === 'string' &&
    Array.isArray(data.items)
  )
}

function readExportFile(filePath: string): TakrorExport {
  const raw = fs.readFileSync(filePath, 'utf-8')
  const data = JSON.parse(raw) as TakrorExport

  if (!validateExport(data)) {
    throw new Error('Invalid .takror file')
  }

  return data
}

function sanitizeText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null
  }
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim()
}

function buildExport(spaceId: number): TakrorExport {
  const space = getSpaceById(spaceId)
  if (!space) {
    throw new Error('Space not found')
  }

  const db = getDb()
  const items = getItemsBySpace(spaceId)
  const logsByItem = db.prepare(
    `SELECT reviewed_at, rating, scheduled_days, elapsed_days, state
     FROM review_logs
     WHERE item_id = ?
     ORDER BY reviewed_at ASC`,
  )

  return {
    takror_version: '1.0',
    exported_at: Date.now(),
    space: {
      name: space.name,
      color: space.color,
      icon: space.icon,
      active_days: space.activeDays,
    },
    items: items.map((item) => ({
      title: item.title,
      description: item.description,
      priority: item.priority,
      estimated_minutes: item.estimatedMinutes,
      status: item.status,
      fsrs_state: {
        difficulty: item.fsrs.difficulty,
        stability: item.fsrs.stability,
        retrievability: item.fsrs.retrievability,
        due_date: item.fsrs.dueDate,
        last_reviewed_at: item.fsrs.lastReviewedAt,
        review_count: item.fsrs.reviewCount,
        state: item.fsrs.state,
      },
      review_logs: logsByItem.all(item.id),
    })),
  }
}

function resolveTargetSpace(data: TakrorExport, mode: 'merge' | 'rename', newName?: string): number {
  const spaces = getSpaces()
  const existing = spaces.find((space) => space.name === data.space.name)

  if (mode === 'merge' && existing) {
    return existing.id
  }

  const preferred = mode === 'rename' ? newName ?? data.space.name : data.space.name
  const name = sanitizeText(preferred) || data.space.name
  const created = createSpace({
    name,
    color: data.space.color,
    icon: data.space.icon,
    activeDays: data.space.active_days,
  })

  return created.id
}

function insertItems(spaceId: number, items: ExportedItem[]): number {
  const db = getDb()
  const insertItem = db.prepare(
    `INSERT INTO items (space_id, title, description, priority, estimated_minutes, status, created_at, mastered_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  const insertFsrs = db.prepare(
    `INSERT INTO fsrs_state (item_id, difficulty, stability, retrievability, due_date, last_reviewed_at, review_count, state)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  const insertLog = db.prepare(
    `INSERT INTO review_logs (item_id, reviewed_at, rating, scheduled_days, elapsed_days, state)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )

  const now = Date.now()
  let count = 0

  const tx = db.transaction(() => {
    for (const item of items) {
      const title = sanitizeText(item.title) ?? 'Untitled'
      const description = sanitizeText(item.description ?? null)
      const result = insertItem.run(
        spaceId,
        title,
        description,
        item.priority,
        item.estimated_minutes ?? null,
        item.status,
        now,
        item.status === 'mastered' ? now : null,
      )

      const itemId = Number(result.lastInsertRowid)

      insertFsrs.run(
        itemId,
        item.fsrs_state.difficulty,
        item.fsrs_state.stability,
        item.fsrs_state.retrievability,
        item.fsrs_state.due_date,
        item.fsrs_state.last_reviewed_at,
        item.fsrs_state.review_count,
        item.fsrs_state.state,
      )

      for (const log of item.review_logs) {
        insertLog.run(
          itemId,
          log.reviewed_at,
          log.rating,
          log.scheduled_days,
          log.elapsed_days,
          log.state,
        )
      }

      count += 1
    }
  })

  tx()
  return count
}

/**
 * Register IPC handlers for import/export.
 */
export function registerImportExportHandlers(): void {
  handleIpc(IPC_CHANNELS.exportSpace, async (spaceId: number) => {
    const payload = buildExport(spaceId)
    const result = await dialog.showSaveDialog({
      title: 'Export Space',
      defaultPath: path.join(process.cwd(), `${payload.space.name}.takror`),
      filters: [{ name: 'Takror', extensions: ['takror'] }],
    })

    if (result.canceled || !result.filePath) {
      throw new Error('Export canceled')
    }

    fs.writeFileSync(result.filePath, JSON.stringify(payload, null, 2), 'utf-8')
    return { filePath: result.filePath }
  })

  handleIpc(IPC_CHANNELS.importPick, async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Space',
      properties: ['openFile'],
      filters: [{ name: 'Takror', extensions: ['takror'] }],
    })

    if (result.canceled || result.filePaths.length === 0) {
      throw new Error('Import canceled')
    }

    const filePath = result.filePaths[0]
    const data = readExportFile(filePath)
    return { filePath, data }
  })

  handleIpc(IPC_CHANNELS.importFromPath, async (filePath: string) => {
    const resolved = path.resolve(filePath)
    const data = readExportFile(resolved)
    return { filePath: resolved, data }
  })

  handleIpc(IPC_CHANNELS.importApply, async (payload: ImportApplyPayload) => {
    if (!validateExport(payload.data)) {
      throw new Error('Invalid .takror file')
    }

    const spaceId = resolveTargetSpace(payload.data, payload.mode, payload.newName)
    const imported = insertItems(spaceId, payload.data.items)
    return { imported, spaceId }
  })
}
