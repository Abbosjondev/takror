import Database from 'better-sqlite3'
import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { applyMigrations } from './schema'

let db: Database.Database | null = null
let dbPath = ''

/**
 * Resolve the on-disk SQLite database path for the app.
 */
export function getDatabasePath(): string {
  if (!dbPath) {
    const userData = app.getPath('userData')
    dbPath = path.join(userData, 'takror.db')
  }
  return dbPath
}

/**
 * Initialize the SQLite database and run migrations if needed.
 */
export function initializeDatabase(): Database.Database {
  if (db) {
    return db
  }

  const filePath = getDatabasePath()
  const dir = path.dirname(filePath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  db = new Database(filePath)
  db.pragma('foreign_keys = ON')
  applyMigrations(db)
  return db
}

/**
 * Get the active database connection.
 */
export function getDb(): Database.Database {
  if (!db) {
    return initializeDatabase()
  }
  return db
}

/**
 * Close the database connection if it exists.
 */
export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
  }
}

/**
 * Create a rotating backup of the database (up to 3 files).
 */
export function backupDatabase(): void {
  const sourcePath = getDatabasePath()
  if (!fs.existsSync(sourcePath)) {
    return
  }

  const backupDir = path.join(app.getPath('userData'), 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }

  const slots = [
    path.join(backupDir, 'takror-backup-2.db'),
    path.join(backupDir, 'takror-backup-1.db'),
    path.join(backupDir, 'takror-backup-0.db'),
  ]

  if (fs.existsSync(slots[0])) {
    fs.unlinkSync(slots[0])
  }
  if (fs.existsSync(slots[1])) {
    fs.renameSync(slots[1], slots[0])
  }
  if (fs.existsSync(slots[2])) {
    fs.renameSync(slots[2], slots[1])
  }

  fs.copyFileSync(sourcePath, slots[2])
}
