import { app, BrowserWindow, shell } from 'electron'
import Store from 'electron-store'
import fs from 'node:fs'
import path from 'node:path'
import { backupDatabase, closeDatabase, getDatabasePath, initializeDatabase } from './database/db'
import { registerIpcHandlers } from './ipc'
import type { Settings } from '../shared/types'

const devServerUrl = process.env.VITE_DEV_SERVER_URL ?? process.env.ELECTRON_RENDERER_URL
const rendererHtml = path.join(__dirname, '../renderer/index.html')
const preloadPath = (() => {
  const jsPath = path.join(__dirname, '../preload/index.js')
  if (fs.existsSync(jsPath)) {
    return jsPath
  }
  return path.join(__dirname, '../preload/index.mjs')
})()

let mainWindow: BrowserWindow | null = null

if (process.platform === 'linux') {
  // Avoid GPU init failures when running under headless/Xvfb.
  app.disableHardwareAcceleration()
  app.commandLine.appendSwitch('disable-gpu')
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    title: 'Takror',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: preloadPath,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(rendererHtml)
  }
}

function createSettingsStore(): Store<Settings> {
  return new Store<Settings>({
    name: 'settings',
    defaults: {
      theme: 'system',
      defaultSpaceId: null,
      dailyLimitMinutes: 60,
      requestedRetention: 0.9,
      streakFreeze: true,
      onboardingComplete: false,
    },
  })
}

app.setAppUserModelId('com.takror.app')

app.whenReady().then(() => {
  initializeDatabase()
  const settingsStore = createSettingsStore()
  registerIpcHandlers({ settingsStore, databasePath: getDatabasePath() })
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  backupDatabase()
  closeDatabase()
})
