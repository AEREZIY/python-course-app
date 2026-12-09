interface CourseProgress {
  activeLessonId: number
  completedLessons: number[]
  scores: Record<number, number>
  unlockedAchievements: string[]
}

type AIProvider = 'none' | 'openai' | 'ollama'

interface PublicAISettings {
  provider: AIProvider
  model: string
  configured: boolean
  setupCompleted: boolean
}

interface AICheckRequest {
  task: string
  code: string
  input?: string
  output: string
  error: string | null
}

interface AIResponse {
  is_correct: boolean
  feedback: string
  hints: string[]
  score: number
}

interface AISetupProgress {
  stage: 'install' | 'start' | 'download' | 'ready'
  message: string
  percent?: number
}

interface Window {
  electronAPI: {
    getAppVersion: () => Promise<string>
    saveProgress: (progress: CourseProgress) => Promise<boolean>
    loadProgress: () => Promise<CourseProgress | null>
    getAISettings: () => Promise<PublicAISettings>
    configureOpenAI: (apiKey: string) => Promise<PublicAISettings>
    setupLocalAI: (model: string) => Promise<PublicAISettings>
    skipAISetup: () => Promise<PublicAISettings>
    checkSolution: (request: AICheckRequest) => Promise<AIResponse>
    openExternal: (url: string) => Promise<boolean>
    onAISetupProgress: (callback: (progress: AISetupProgress) => void) => () => void
  }
}
