import type Database from 'better-sqlite3'

const MIGRATIONS: Array<{ id: number; sql: string }> = [
  {
    id: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS spaces (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        active_days TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        sort_order INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        space_id INTEGER NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT,
        priority INTEGER NOT NULL DEFAULT 3,
        estimated_minutes INTEGER,
        status TEXT NOT NULL DEFAULT 'active',
        created_at INTEGER NOT NULL,
        mastered_at INTEGER,
        CONSTRAINT valid_priority CHECK (priority BETWEEN 1 AND 4),
        CONSTRAINT valid_status CHECK (status IN ('active', 'mastered'))
      );

      CREATE TABLE IF NOT EXISTS fsrs_state (
        item_id INTEGER PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
        difficulty REAL NOT NULL DEFAULT 5.0,
        stability REAL NOT NULL DEFAULT 1.0,
        retrievability REAL NOT NULL DEFAULT 1.0,
        due_date INTEGER NOT NULL,
        last_reviewed_at INTEGER,
        review_count INTEGER NOT NULL DEFAULT 0,
        state TEXT NOT NULL DEFAULT 'new'
      );

      CREATE TABLE IF NOT EXISTS review_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        reviewed_at INTEGER NOT NULL,
        rating INTEGER NOT NULL,
        scheduled_days INTEGER,
        elapsed_days INTEGER,
        state TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_items_space_id ON items(space_id);
      CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
      CREATE INDEX IF NOT EXISTS idx_fsrs_due_date ON fsrs_state(due_date);
      CREATE INDEX IF NOT EXISTS idx_review_logs_item_id ON review_logs(item_id);
    `,
  },
]

function getSchemaVersion(db: Database.Database): number {
  const row = db
    .prepare('SELECT value FROM app_meta WHERE key = ?')
    .get('schema_version') as { value?: string } | undefined
  return row?.value ? Number(row.value) : 0
}

function setSchemaVersion(db: Database.Database, version: number): void {
  db.prepare(
    `INSERT INTO app_meta (key, value)
     VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run('schema_version', String(version))
}

/**
 * Apply pending schema migrations in order.
 */
export function applyMigrations(db: Database.Database): void {
  db.exec('CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);')
  const current = getSchemaVersion(db)
  const pending = MIGRATIONS.filter((migration) => migration.id > current)

  for (const migration of pending) {
    db.exec(migration.sql)
    setSchemaVersion(db, migration.id)
  }
}
