import { app, ipcMain, dialog, shell, BrowserWindow } from "electron";
import Store from "electron-store";
import path from "node:path";
import Database from "better-sqlite3";
import fs from "node:fs";
import __cjs_mod__ from "node:module";
const __filename = import.meta.filename;
const __dirname = import.meta.dirname;
const require2 = __cjs_mod__.createRequire(import.meta.url);
const MIGRATIONS = [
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
    `
  }
];
function getSchemaVersion(db2) {
  const row = db2.prepare("SELECT value FROM app_meta WHERE key = ?").get("schema_version");
  return row?.value ? Number(row.value) : 0;
}
function setSchemaVersion(db2, version) {
  db2.prepare(
    `INSERT INTO app_meta (key, value)
     VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run("schema_version", String(version));
}
function applyMigrations(db2) {
  db2.exec("CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);");
  const current = getSchemaVersion(db2);
  const pending = MIGRATIONS.filter((migration) => migration.id > current);
  for (const migration of pending) {
    db2.exec(migration.sql);
    setSchemaVersion(db2, migration.id);
  }
}
let db = null;
let dbPath = "";
function getDatabasePath() {
  if (!dbPath) {
    const userData = app.getPath("userData");
    dbPath = path.join(userData, "takror.db");
  }
  return dbPath;
}
function initializeDatabase() {
  if (db) {
    return db;
  }
  const filePath = getDatabasePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  db = new Database(filePath);
  db.pragma("foreign_keys = ON");
  applyMigrations(db);
  return db;
}
function getDb() {
  if (!db) {
    return initializeDatabase();
  }
  return db;
}
function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
function backupDatabase() {
  const sourcePath = getDatabasePath();
  if (!fs.existsSync(sourcePath)) {
    return;
  }
  const backupDir = path.join(app.getPath("userData"), "backups");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const slots = [
    path.join(backupDir, "takror-backup-2.db"),
    path.join(backupDir, "takror-backup-1.db"),
    path.join(backupDir, "takror-backup-0.db")
  ];
  if (fs.existsSync(slots[0])) {
    fs.unlinkSync(slots[0]);
  }
  if (fs.existsSync(slots[1])) {
    fs.renameSync(slots[1], slots[0]);
  }
  if (fs.existsSync(slots[2])) {
    fs.renameSync(slots[2], slots[1]);
  }
  fs.copyFileSync(sourcePath, slots[2]);
}
const IPC_CHANNELS = {
  appInfo: "app:info",
  settingsGet: "settings:get",
  settingsUpdate: "settings:update",
  spacesGet: "spaces:get",
  spacesCreate: "spaces:create",
  spacesUpdate: "spaces:update",
  spacesDelete: "spaces:delete",
  itemsGet: "items:get",
  itemsCreate: "items:create",
  itemsUpdate: "items:update",
  itemsDelete: "items:delete",
  itemsMaster: "items:master",
  itemsRestore: "items:restore",
  itemsDefer: "items:defer",
  reviewsLog: "reviews:log",
  reviewsRange: "reviews:range",
  statsDaily: "stats:daily",
  importPick: "import:pick",
  importFromPath: "import:from-path",
  importApply: "import:apply",
  exportSpace: "export:space",
  dataReset: "data:reset",
  openDbFolder: "db:open-folder"
};
function toErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
}
function handleIpc(channel, handler) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      const data = await handler(...args);
      return { ok: true, data };
    } catch (error) {
      return { ok: false, error: { message: toErrorMessage(error) } };
    }
  });
}
function sanitizeText$1(value) {
  if (value === null || value === void 0) {
    return null;
  }
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim();
}
function mapSpace(row) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    activeDays: JSON.parse(row.active_days),
    createdAt: row.created_at,
    sortOrder: row.sort_order ?? 0
  };
}
function mapItem(row) {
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
      state: row.fsrs_state
    }
  };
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
`;
function getSpaces(db2 = getDb()) {
  const rows = db2.prepare("SELECT * FROM spaces ORDER BY sort_order ASC, created_at ASC").all();
  return rows.map(mapSpace);
}
function getSpaceById(id, db2 = getDb()) {
  const row = db2.prepare("SELECT * FROM spaces WHERE id = ?").get(id);
  return row ? mapSpace(row) : null;
}
function createSpace(input, db2 = getDb()) {
  const now = Date.now();
  const name = sanitizeText$1(input.name) ?? "Untitled";
  const color = sanitizeText$1(input.color) ?? "#3b82f6";
  const icon = sanitizeText$1(input.icon) ?? "Book";
  const activeDays = JSON.stringify(input.activeDays);
  const sortOrder = input.sortOrder ?? 0;
  const result = db2.prepare(
    `INSERT INTO spaces (name, color, icon, active_days, created_at, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
  ).run(name, color, icon, activeDays, now, sortOrder);
  const row = db2.prepare("SELECT * FROM spaces WHERE id = ?").get(result.lastInsertRowid);
  return mapSpace(row);
}
function updateSpace(input, db2 = getDb()) {
  const name = sanitizeText$1(input.name) ?? "Untitled";
  const color = sanitizeText$1(input.color) ?? "#3b82f6";
  const icon = sanitizeText$1(input.icon) ?? "Book";
  const activeDays = JSON.stringify(input.activeDays);
  db2.prepare(
    `UPDATE spaces
     SET name = ?, color = ?, icon = ?, active_days = ?, sort_order = ?
     WHERE id = ?`
  ).run(name, color, icon, activeDays, input.sortOrder, input.id);
  const row = db2.prepare("SELECT * FROM spaces WHERE id = ?").get(input.id);
  return mapSpace(row);
}
function deleteSpace(id, db2 = getDb()) {
  db2.prepare("DELETE FROM spaces WHERE id = ?").run(id);
}
function getItems(filter = {}, db2 = getDb()) {
  const clauses = [];
  const params = [];
  if (filter.spaceId) {
    clauses.push("items.space_id = ?");
    params.push(filter.spaceId);
  }
  if (filter.status) {
    clauses.push("items.status = ?");
    params.push(filter.status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db2.prepare(`${ITEM_SELECT} ${where} ORDER BY items.created_at DESC`).all(...params);
  return rows.map(mapItem);
}
function getItemsBySpace(spaceId, db2 = getDb()) {
  const rows = db2.prepare(`${ITEM_SELECT} WHERE items.space_id = ? ORDER BY items.created_at DESC`).all(spaceId);
  return rows.map(mapItem);
}
function createItem(input, db2 = getDb()) {
  const now = Date.now();
  const title = sanitizeText$1(input.title) ?? "Untitled";
  const description = sanitizeText$1(input.description ?? null);
  const estimatedMinutes = input.estimatedMinutes ?? null;
  const result = db2.prepare(
    `INSERT INTO items (space_id, title, description, priority, estimated_minutes, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'active', ?)`
  ).run(input.spaceId, title, description, input.priority, estimatedMinutes, now);
  const itemId = Number(result.lastInsertRowid);
  db2.prepare(
    `INSERT INTO fsrs_state (item_id, difficulty, stability, retrievability, due_date, last_reviewed_at, review_count, state)
     VALUES (?, 5.0, 1.0, 1.0, ?, NULL, 0, 'new')`
  ).run(itemId, now);
  const row = db2.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(itemId);
  return mapItem(row);
}
function updateItem(input, db2 = getDb()) {
  const title = sanitizeText$1(input.title) ?? "Untitled";
  const description = sanitizeText$1(input.description ?? null);
  const estimatedMinutes = input.estimatedMinutes ?? null;
  db2.prepare(
    `UPDATE items
     SET space_id = ?, title = ?, description = ?, priority = ?, estimated_minutes = ?, status = ?
     WHERE id = ?`
  ).run(
    input.spaceId,
    title,
    description,
    input.priority,
    estimatedMinutes,
    input.status,
    input.id
  );
  const row = db2.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(input.id);
  return mapItem(row);
}
function deleteItem(id, db2 = getDb()) {
  db2.prepare("DELETE FROM items WHERE id = ?").run(id);
}
function markItemMastered(id, db2 = getDb()) {
  const now = Date.now();
  db2.prepare(`UPDATE items SET status = 'mastered', mastered_at = ? WHERE id = ?`).run(now, id);
  const row = db2.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(id);
  return mapItem(row);
}
function restoreItem(id, db2 = getDb()) {
  db2.prepare(`UPDATE items SET status = 'active', mastered_at = NULL WHERE id = ?`).run(id);
  const row = db2.prepare(`${ITEM_SELECT} WHERE items.id = ?`).get(id);
  return mapItem(row);
}
function deferItems(itemIds, newDueDate, db2 = getDb()) {
  if (itemIds.length === 0) {
    return;
  }
  const placeholders = itemIds.map(() => "?").join(", ");
  db2.prepare(`UPDATE fsrs_state SET due_date = ? WHERE item_id IN (${placeholders})`).run(
    newDueDate,
    ...itemIds
  );
}
function logReview(payload, db2 = getDb()) {
  db2.prepare(
    `UPDATE fsrs_state
     SET difficulty = ?,
         stability = ?,
         retrievability = ?,
         due_date = ?,
         last_reviewed_at = ?,
         review_count = ?,
         state = ?
     WHERE item_id = ?`
  ).run(
    payload.state.difficulty,
    payload.state.stability,
    payload.state.retrievability,
    payload.state.dueDate,
    payload.state.lastReviewedAt,
    payload.state.reviewCount,
    payload.state.state,
    payload.itemId
  );
  db2.prepare(
    `INSERT INTO review_logs (item_id, reviewed_at, rating, scheduled_days, elapsed_days, state)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    payload.itemId,
    payload.state.lastReviewedAt ?? Date.now(),
    payload.rating,
    payload.scheduledDays,
    payload.elapsedDays,
    payload.state.state
  );
}
function getReviewLogs(range, db2 = getDb()) {
  const rows = db2.prepare(
    `SELECT id, item_id, reviewed_at, rating, scheduled_days, elapsed_days, state
       FROM review_logs
       WHERE reviewed_at BETWEEN ? AND ?
       ORDER BY reviewed_at DESC`
  ).all(range.start, range.end);
  return rows.map((row) => ({
    id: row.id,
    itemId: row.item_id,
    reviewedAt: row.reviewed_at,
    rating: row.rating,
    scheduledDays: row.scheduled_days ?? null,
    elapsedDays: row.elapsed_days ?? null,
    state: row.state
  }));
}
function getDailyStats(range, db2 = getDb()) {
  const rows = db2.prepare(
    `SELECT
         strftime('%Y-%m-%d', reviewed_at / 1000, 'unixepoch', 'localtime') AS day,
         COUNT(*) AS count,
         SUM(COALESCE(items.estimated_minutes, 0)) AS minutes,
         CAST(SUM(CASE WHEN rating >= 3 THEN 1 ELSE 0 END) AS REAL) / COUNT(*) AS retention
       FROM review_logs
       JOIN items ON items.id = review_logs.item_id
       WHERE reviewed_at BETWEEN ? AND ?
       GROUP BY day
       ORDER BY day ASC`
  ).all(range.start, range.end);
  return rows.map((row) => ({
    date: row.day,
    count: row.count,
    minutes: row.minutes ?? 0,
    retentionRate: row.retention ?? 0
  }));
}
function resetAllData(db2 = getDb()) {
  db2.exec("DELETE FROM review_logs;");
  db2.exec("DELETE FROM fsrs_state;");
  db2.exec("DELETE FROM items;");
  db2.exec("DELETE FROM spaces;");
}
function validateExport(data) {
  return data && typeof data.takror_version === "string" && typeof data.exported_at === "number" && data.space && typeof data.space.name === "string" && Array.isArray(data.items);
}
function readExportFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  const data = JSON.parse(raw);
  if (!validateExport(data)) {
    throw new Error("Invalid .takror file");
  }
  return data;
}
function sanitizeText(value) {
  if (value === null || value === void 0) {
    return null;
  }
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim();
}
function buildExport(spaceId) {
  const space = getSpaceById(spaceId);
  if (!space) {
    throw new Error("Space not found");
  }
  const db2 = getDb();
  const items = getItemsBySpace(spaceId);
  const logsByItem = db2.prepare(
    `SELECT reviewed_at, rating, scheduled_days, elapsed_days, state
     FROM review_logs
     WHERE item_id = ?
     ORDER BY reviewed_at ASC`
  );
  return {
    takror_version: "1.0",
    exported_at: Date.now(),
    space: {
      name: space.name,
      color: space.color,
      icon: space.icon,
      active_days: space.activeDays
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
        state: item.fsrs.state
      },
      review_logs: logsByItem.all(item.id)
    }))
  };
}
function resolveTargetSpace(data, mode, newName) {
  const spaces = getSpaces();
  const existing = spaces.find((space) => space.name === data.space.name);
  if (mode === "merge" && existing) {
    return existing.id;
  }
  const preferred = mode === "rename" ? newName ?? data.space.name : data.space.name;
  const name = sanitizeText(preferred) || data.space.name;
  const created = createSpace({
    name,
    color: data.space.color,
    icon: data.space.icon,
    activeDays: data.space.active_days
  });
  return created.id;
}
function insertItems(spaceId, items) {
  const db2 = getDb();
  const insertItem = db2.prepare(
    `INSERT INTO items (space_id, title, description, priority, estimated_minutes, status, created_at, mastered_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertFsrs = db2.prepare(
    `INSERT INTO fsrs_state (item_id, difficulty, stability, retrievability, due_date, last_reviewed_at, review_count, state)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertLog = db2.prepare(
    `INSERT INTO review_logs (item_id, reviewed_at, rating, scheduled_days, elapsed_days, state)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const now = Date.now();
  let count = 0;
  const tx = db2.transaction(() => {
    for (const item of items) {
      const title = sanitizeText(item.title) ?? "Untitled";
      const description = sanitizeText(item.description ?? null);
      const result = insertItem.run(
        spaceId,
        title,
        description,
        item.priority,
        item.estimated_minutes ?? null,
        item.status,
        now,
        item.status === "mastered" ? now : null
      );
      const itemId = Number(result.lastInsertRowid);
      insertFsrs.run(
        itemId,
        item.fsrs_state.difficulty,
        item.fsrs_state.stability,
        item.fsrs_state.retrievability,
        item.fsrs_state.due_date,
        item.fsrs_state.last_reviewed_at,
        item.fsrs_state.review_count,
        item.fsrs_state.state
      );
      for (const log of item.review_logs) {
        insertLog.run(
          itemId,
          log.reviewed_at,
          log.rating,
          log.scheduled_days,
          log.elapsed_days,
          log.state
        );
      }
      count += 1;
    }
  });
  tx();
  return count;
}
function registerImportExportHandlers() {
  handleIpc(IPC_CHANNELS.exportSpace, async (spaceId) => {
    const payload = buildExport(spaceId);
    const result = await dialog.showSaveDialog({
      title: "Export Space",
      defaultPath: path.join(process.cwd(), `${payload.space.name}.takror`),
      filters: [{ name: "Takror", extensions: ["takror"] }]
    });
    if (result.canceled || !result.filePath) {
      throw new Error("Export canceled");
    }
    fs.writeFileSync(result.filePath, JSON.stringify(payload, null, 2), "utf-8");
    return { filePath: result.filePath };
  });
  handleIpc(IPC_CHANNELS.importPick, async () => {
    const result = await dialog.showOpenDialog({
      title: "Import Space",
      properties: ["openFile"],
      filters: [{ name: "Takror", extensions: ["takror"] }]
    });
    if (result.canceled || result.filePaths.length === 0) {
      throw new Error("Import canceled");
    }
    const filePath = result.filePaths[0];
    const data = readExportFile(filePath);
    return { filePath, data };
  });
  handleIpc(IPC_CHANNELS.importFromPath, async (filePath) => {
    const resolved = path.resolve(filePath);
    const data = readExportFile(resolved);
    return { filePath: resolved, data };
  });
  handleIpc(IPC_CHANNELS.importApply, async (payload) => {
    if (!validateExport(payload.data)) {
      throw new Error("Invalid .takror file");
    }
    const spaceId = resolveTargetSpace(payload.data, payload.mode, payload.newName);
    const imported = insertItems(spaceId, payload.data.items);
    return { imported, spaceId };
  });
}
function registerItemHandlers() {
  handleIpc(IPC_CHANNELS.itemsGet, (filter) => getItems(filter));
  handleIpc(IPC_CHANNELS.itemsCreate, (input) => createItem(input));
  handleIpc(IPC_CHANNELS.itemsUpdate, (input) => updateItem(input));
  handleIpc(IPC_CHANNELS.itemsDelete, (id) => deleteItem(id));
  handleIpc(IPC_CHANNELS.itemsMaster, (id) => markItemMastered(id));
  handleIpc(IPC_CHANNELS.itemsRestore, (id) => restoreItem(id));
  handleIpc(
    IPC_CHANNELS.itemsDefer,
    (payload) => deferItems(payload.itemIds, payload.newDueDate)
  );
  handleIpc(IPC_CHANNELS.reviewsLog, (payload) => logReview(payload));
  handleIpc(IPC_CHANNELS.dataReset, () => resetAllData());
}
function normalizeSettings(settings) {
  const retention = Math.min(Math.max(settings.requestedRetention, 0.8), 0.95);
  return {
    ...settings,
    dailyLimitMinutes: Math.min(Math.max(settings.dailyLimitMinutes, 30), 120),
    requestedRetention: retention
  };
}
function registerSettingsHandlers(store) {
  handleIpc(IPC_CHANNELS.settingsGet, () => normalizeSettings(store.store));
  handleIpc(IPC_CHANNELS.settingsUpdate, (updates) => {
    const merged = normalizeSettings({ ...store.store, ...updates });
    store.store = merged;
    return merged;
  });
}
function registerSpaceHandlers() {
  handleIpc(IPC_CHANNELS.spacesGet, () => getSpaces());
  handleIpc(IPC_CHANNELS.spacesCreate, (input) => createSpace(input));
  handleIpc(IPC_CHANNELS.spacesUpdate, (input) => updateSpace(input));
  handleIpc(IPC_CHANNELS.spacesDelete, (id) => deleteSpace(id));
}
function registerStatsHandlers() {
  handleIpc(
    IPC_CHANNELS.reviewsRange,
    (range) => getReviewLogs(range)
  );
  handleIpc(
    IPC_CHANNELS.statsDaily,
    (range) => getDailyStats(range)
  );
}
function registerIpcHandlers(deps) {
  handleIpc(IPC_CHANNELS.appInfo, () => ({
    appVersion: app.getVersion(),
    databasePath: deps.databasePath
  }));
  handleIpc(IPC_CHANNELS.openDbFolder, () => {
    shell.showItemInFolder(deps.databasePath);
  });
  registerSettingsHandlers(deps.settingsStore);
  registerSpaceHandlers();
  registerItemHandlers();
  registerStatsHandlers();
  registerImportExportHandlers();
}
const devServerUrl = process.env.VITE_DEV_SERVER_URL ?? process.env.ELECTRON_RENDERER_URL;
const rendererHtml = path.join(__dirname, "../renderer/index.html");
const preloadPath = path.join(__dirname, "../preload/index.js");
let mainWindow = null;
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    title: "Takror",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: preloadPath
    }
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(rendererHtml);
  }
}
function createSettingsStore() {
  return new Store({
    name: "settings",
    defaults: {
      theme: "system",
      defaultSpaceId: null,
      dailyLimitMinutes: 60,
      requestedRetention: 0.9,
      streakFreeze: true,
      onboardingComplete: false
    }
  });
}
app.setAppUserModelId("com.takror.app");
app.whenReady().then(() => {
  initializeDatabase();
  const settingsStore = createSettingsStore();
  registerIpcHandlers({ settingsStore, databasePath: getDatabasePath() });
  createMainWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
app.on("before-quit", () => {
  backupDatabase();
  closeDatabase();
});
