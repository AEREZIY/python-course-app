import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Code2, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import AchievementToast from './components/AchievementToast'
import AISetupModal from './components/AISetupModal'
import LessonView from './components/LessonView'
import SettingsModal from './components/SettingsModal'
import Sidebar from './components/Sidebar'
import StatsModal from './components/StatsModal'
import { course } from './data/course'
import { useProgress } from './hooks/useProgress'

const SETTINGS_KEY = 'python-course-app.settings'

const App = () => {
  const { progress, stats, isLoading, markLessonComplete, selectLesson, newAchievement, dismissAchievement } = useProgress()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [version, setVersion] = useState('')
  const [isStatsOpen, setIsStatsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [editorFontSize, setEditorFontSize] = useState(14)
  const [animationsEnabled, setAnimationsEnabled] = useState(true)
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const [isAISetupOpen, setIsAISetupOpen] = useState(false)
  const [isAISetupFirstRun, setIsAISetupFirstRun] = useState(false)
  const [aiSettingsLoaded, setAISettingsLoaded] = useState(false)
  const [aiSettings, setAISettings] = useState<PublicAISettings>({
    provider: 'none', model: '', configured: false, setupCompleted: false
  })

  const activeLesson = useMemo(
    () => course.find((lesson) => lesson.id === progress.activeLessonId) ?? course[0],
    [progress.activeLessonId]
  )
  const activeLessonIndex = course.findIndex((lesson) => lesson.id === activeLesson.id)
  const previousLessonId = course[activeLessonIndex - 1]?.id ?? activeLesson.id
  const nextLessonId = course[activeLessonIndex + 1]?.id ?? activeLesson.id
  const hasProgressStorage = typeof window.electronAPI?.saveProgress === 'function'

  useEffect(() => {
    void window.electronAPI?.getAppVersion().then(setVersion).catch(() => undefined)
  }, [])

  useEffect(() => {
    let active = true
    const loadAISettings = async () => {
      try {
        const settings = await window.electronAPI.getAISettings()
        if (!active) return
        setAISettings(settings)
        if (!settings.setupCompleted) {
          setIsAISetupFirstRun(true)
          setIsAISetupOpen(true)
        }
      } catch {
        if (active) setAISettings({ provider: 'none', model: '', configured: false, setupCompleted: true })
      } finally {
        if (active) setAISettingsLoaded(true)
      }
    }
    void loadAISettings()
    return () => { active = false }
  }, [])

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? 'null')
      if (stored && typeof stored === 'object') {
        const settings = stored as Record<string, unknown>
        if (typeof settings.editorFontSize === 'number') {
          setEditorFontSize(Math.max(12, Math.min(22, Math.round(settings.editorFontSize))))
        }
        if (typeof settings.animationsEnabled === 'boolean') setAnimationsEnabled(settings.animationsEnabled)
      }
    } catch {
      // Preferences are optional; defaults keep the app usable if storage is unavailable.
    } finally {
      setSettingsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!settingsLoaded) return
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ editorFontSize, animationsEnabled }))
    } catch {
      // Keep current preferences in memory when persistent storage is unavailable.
    }
  }, [animationsEnabled, editorFontSize, settingsLoaded])

  const goToLesson = (lessonId: number) => { void selectLesson(lessonId) }
  const openAISetup = () => {
    setIsSettingsOpen(false)
    setIsAISetupFirstRun(false)
    setIsAISetupOpen(true)
  }
  const handleAISettingsChanged = (settings: PublicAISettings) => {
    setAISettings(settings)
    setIsAISetupFirstRun(false)
    setIsAISetupOpen(false)
  }

  if (isLoading || !aiSettingsLoaded) {
    return (
      <main className="app-shell">
        <section className="workspace"><div className="progress-loading">Загрузка прогресса курса…</div></section>
      </main>
    )
  }

  const lessonView = (
    <LessonView
      key={activeLesson.id}
      lesson={activeLesson}
      isCompleted={progress.completedLessons.includes(activeLesson.id)}
      score={progress.scores[activeLesson.id] ?? 0}
      editorFontSize={editorFontSize}
      aiConfigured={aiSettings.configured}
      onConfigureAI={openAISetup}
      hasPrevious={activeLessonIndex > 0}
      hasNext={activeLessonIndex < course.length - 1}
      onComplete={(score) => { void markLessonComplete(activeLesson.id, score) }}
      onPrevious={() => goToLesson(previousLessonId)}
      onNext={() => goToLesson(nextLessonId)}
    />
  )

  return (
    <main className="app-shell">
      {sidebarOpen && (
        <Sidebar
          activeLessonId={activeLesson.id}
          completedLessonIds={progress.completedLessons}
          scores={progress.scores}
          onSelectLesson={goToLesson}
          onOpenStats={() => setIsStatsOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      )}
      <section className="workspace">
        <header className="app-toolbar">
          <div className="toolbar-leading">
            <button
              className="icon-button sidebar-toggle"
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label={sidebarOpen ? 'Свернуть список уроков' : 'Показать список уроков'}
              title={sidebarOpen ? 'Свернуть список уроков' : 'Показать список уроков'}
            >
              {sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
            </button>
            <div className="breadcrumb"><Code2 size={15} aria-hidden="true" /><span>Python с нуля</span><span className="breadcrumb-divider">/</span><span>{activeLesson.title}</span></div>
          </div>
          <div className="toolbar-meta">
            <span className="saved-status"><span className={`status-dot${hasProgressStorage ? '' : ' is-loading'}`} />{hasProgressStorage ? 'Прогресс сохраняется' : 'Прогресс только в памяти'}</span>
            <span className="version-label">{version ? `v${version}` : 'Бета'}</span>
          </div>
        </header>
        {animationsEnabled ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              className="lesson-transition-wrapper"
              key={activeLesson.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.18 }}
            >
              {lessonView}
            </motion.div>
          </AnimatePresence>
        ) : <div className="lesson-transition-wrapper">{lessonView}</div>}
        <footer className="status-bar">
          <div className="status-course"><span className="status-green" />Основы Python</div>
          <div className="status-progress">{progress.completedLessons.length} из {course.length} уроков завершено</div>
          <div className="status-right"><span>Python</span><span>UTF-8</span><span>Пробелы: 4</span></div>
        </footer>
      </section>

      <AchievementToast achievement={newAchievement} onDismiss={dismissAchievement} />
      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        stats={stats}
        unlockedAchievements={progress.unlockedAchievements}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        editorFontSize={editorFontSize}
        onEditorFontSizeChange={setEditorFontSize}
        animationsEnabled={animationsEnabled}
        onAnimationsChange={setAnimationsEnabled}
        aiConfigured={aiSettings.configured}
        aiSummary={aiSettings.provider === 'openai' ? 'OpenAI API' : aiSettings.provider === 'ollama' ? aiSettings.model : 'Не настроен'}
        onConfigureAI={openAISetup}
      />
      <AISetupModal
        isOpen={isAISetupOpen}
        isFirstRun={isAISetupFirstRun}
        currentSettings={aiSettings}
        onClose={() => setIsAISetupOpen(false)}
        onConfigured={handleAISettingsChanged}
        onSkipped={handleAISettingsChanged}
      />
    </main>
  )
}

export default App
