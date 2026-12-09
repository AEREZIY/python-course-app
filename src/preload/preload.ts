import { contextBridge, ipcRenderer } from 'electron'

export type CourseProgress = {
  activeLessonId: number
  completedLessons: number[]
  scores: Record<number, number>
  unlockedAchievements: string[]
}

export type AIProvider = 'none' | 'openai' | 'ollama'
export type PublicAISettings = {
  provider: AIProvider
  model: string
  configured: boolean
  setupCompleted: boolean
}
export type AICheckRequest = {
  task: string
  code: string
  input?: string
  output: string
  error: string | null
}
export type AIResponse = {
  is_correct: boolean
  feedback: string
  hints: string[]
  score: number
}
export type AISetupProgress = {
  stage: 'install' | 'start' | 'download' | 'ready'
  message: string
  percent?: number
}

const electronAPI = {
  getAppVersion: (): Promise<string> => ipcRenderer.invoke('get-app-version'),
  saveProgress: (progress: CourseProgress): Promise<boolean> => ipcRenderer.invoke('save-progress', progress),
  loadProgress: (): Promise<CourseProgress | null> => ipcRenderer.invoke('load-progress'),
  getAISettings: (): Promise<PublicAISettings> => ipcRenderer.invoke('ai:get-settings'),
  configureOpenAI: (apiKey: string): Promise<PublicAISettings> => ipcRenderer.invoke('ai:configure-openai', apiKey),
  setupLocalAI: (model: string): Promise<PublicAISettings> => ipcRenderer.invoke('ai:setup-local', model),
  skipAISetup: (): Promise<PublicAISettings> => ipcRenderer.invoke('ai:skip-setup'),
  checkSolution: (request: AICheckRequest): Promise<AIResponse> => ipcRenderer.invoke('ai:check-solution', request),
  openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke('ai:open-external', url),
  onAISetupProgress: (callback: (progress: AISetupProgress) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: AISetupProgress) => callback(progress)
    ipcRenderer.on('ai:setup-progress', listener)
    return () => ipcRenderer.removeListener('ai:setup-progress', listener)
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
