import { app, BrowserWindow, ipcMain } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'
import { registerAIHandlers } from './ai'
import { assertTrustedSender, isTrustedRendererUrl } from './security'

type CourseProgress = {
  activeLessonId: number
  completedLessons: number[]
  scores: Record<number, number>
  unlockedAchievements: string[]
}

let mainWindow: BrowserWindow | null = null
const progressPath = () => join(app.getPath('userData'), 'progress.json')

function isCourseProgress(value: unknown): value is CourseProgress {
  if (!value || typeof value !== 'object') return false
  const progress = value as Partial<CourseProgress>
  return typeof progress.activeLessonId === 'number'
    && Number.isSafeInteger(progress.activeLessonId)
    && progress.activeLessonId > 0
    && Array.isArray(progress.completedLessons)
    && progress.completedLessons.every((id) => Number.isSafeInteger(id) && id > 0)
    && Boolean(progress.scores)
    && typeof progress.scores === 'object'
    && Array.isArray(progress.unlockedAchievements)
    && progress.unlockedAchievements.every((id) => typeof id === 'string')
    && Object.entries(progress.scores).every(([id, score]) =>
      Number.isSafeInteger(Number(id)) && Number(id) > 0
      && typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100
    )
}

function migrateProgress(value: unknown): CourseProgress | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  const completedSource = Array.isArray(data.completedLessons)
    ? data.completedLessons
    : Array.isArray(data.completedLessonIds)
      ? data.completedLessonIds
      : null
  if (!completedSource) return null

  const scores: Record<number, number> = {}
  if (data.scores && typeof data.scores === 'object' && !Array.isArray(data.scores)) {
    for (const [id, score] of Object.entries(data.scores)) {
      const numericId = Number(id)
      if (Number.isSafeInteger(numericId) && numericId > 0
        && typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100) {
        scores[numericId] = score
      }
    }
  }

  const progress: CourseProgress = {
    activeLessonId: typeof data.activeLessonId === 'number' && Number.isSafeInteger(data.activeLessonId) && data.activeLessonId > 0
      ? data.activeLessonId
      : 1,
    completedLessons: [...new Set(completedSource.filter(
      (id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0
    ))],
    scores,
    unlockedAchievements: Array.isArray(data.unlockedAchievements)
      ? [...new Set(data.unlockedAchievements.filter((id): id is string => typeof id === 'string'))]
      : []
  }
  return isCourseProgress(progress) ? progress : null
}

function registerIpcHandlers() {
  registerAIHandlers()
  ipcMain.handle('get-app-version', (event) => { assertTrustedSender(event); return app.getVersion() })
  ipcMain.handle('load-progress', async (event): Promise<CourseProgress | null> => {
    assertTrustedSender(event)
    try {
      const parsed: unknown = JSON.parse(await fs.readFile(progressPath(), 'utf8'))
      return migrateProgress(parsed)
    } catch {
      return null
    }
  })
  ipcMain.handle('save-progress', async (event, value: unknown): Promise<boolean> => {
    assertTrustedSender(event)
    if (!isCourseProgress(value)) return false
    await fs.mkdir(app.getPath('userData'), { recursive: true })
    await fs.writeFile(progressPath(), JSON.stringify(value, null, 2), 'utf8')
    return true
  })
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#101318',
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  mainWindow = window
  window.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRendererUrl(url)) event.preventDefault()
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) void window.loadURL(devServerUrl)
  else void window.loadFile(join(__dirname, '../index.html'))

  window.on('closed', () => { mainWindow = null })
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
