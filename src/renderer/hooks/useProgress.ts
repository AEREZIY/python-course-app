import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { achievements, type Achievement, type UserStats } from '../data/achievements'
import { course } from '../data/course'

export interface ProgressData {
  activeLessonId: number
  completedLessons: number[]
  scores: Record<number, number>
  unlockedAchievements: string[]
}

const DEFAULT_PROGRESS: ProgressData = {
  activeLessonId: 1,
  completedLessons: [],
  scores: {},
  unlockedAchievements: []
}

function calculateStats(progress: ProgressData): UserStats {
  const completed = progress.completedLessons
  const lessonsByLevel = (level: string) => completed.filter(
    (id) => course.find((lesson) => lesson.id === id)?.level === level
  ).length

  return {
    completedLessons: completed.length,
    totalScore: Object.values(progress.scores).reduce((sum, score) => sum + score, 0),
    perfectScores: Object.values(progress.scores).filter((score) => score === 100).length,
    beginnerCompleted: lessonsByLevel('beginner'),
    intermediateCompleted: lessonsByLevel('intermediate'),
    advancedCompleted: lessonsByLevel('advanced'),
    streakDays: 0
  }
}

function normalizeProgress(value: unknown): ProgressData {
  if (!value || typeof value !== 'object') return DEFAULT_PROGRESS
  const data = value as Record<string, unknown>
  const lessonIds = new Set(course.map((lesson) => lesson.id))
  const storedCompleted = Array.isArray(data.completedLessons)
    ? data.completedLessons
    : Array.isArray(data.completedLessonIds)
      ? data.completedLessonIds
      : []
  const completedLessons = [...new Set(storedCompleted.filter(
    (id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && lessonIds.has(id)
  ))]

  const scores: Record<number, number> = {}
  if (data.scores && typeof data.scores === 'object' && !Array.isArray(data.scores)) {
    for (const [rawId, rawScore] of Object.entries(data.scores)) {
      const id = Number(rawId)
      if (lessonIds.has(id) && typeof rawScore === 'number' && Number.isFinite(rawScore)) {
        scores[id] = Math.max(0, Math.min(100, Math.round(rawScore)))
      }
    }
  }

  const activeLessonId = typeof data.activeLessonId === 'number' && lessonIds.has(data.activeLessonId)
    ? data.activeLessonId
    : 1
  const storedAchievements = Array.isArray(data.unlockedAchievements)
    ? data.unlockedAchievements.filter((id): id is string => typeof id === 'string')
    : []
  const normalized: ProgressData = {
    activeLessonId,
    completedLessons,
    scores,
    unlockedAchievements: [...new Set(storedAchievements)]
  }
  const stats = calculateStats(normalized)
  normalized.unlockedAchievements = [...new Set([
    ...normalized.unlockedAchievements,
    ...achievements.filter((achievement) => achievement.condition(stats)).map((achievement) => achievement.id)
  ])]
  return normalized
}

export function useProgress() {
  const [progress, setProgress] = useState<ProgressData>(DEFAULT_PROGRESS)
  const [isLoading, setIsLoading] = useState(true)
  const [achievementQueue, setAchievementQueue] = useState<Achievement[]>([])
  const progressRef = useRef(DEFAULT_PROGRESS)

  useEffect(() => {
    let mounted = true

    async function load() {
      try {
        const data = await window.electronAPI?.loadProgress()
        if (mounted && data) {
          const normalized = normalizeProgress(data)
          progressRef.current = normalized
          setProgress(normalized)
          void window.electronAPI?.saveProgress(normalized).catch(() => undefined)
        }
      } catch (error) {
        console.error('Не удалось загрузить прогресс:', error)
      } finally {
        if (mounted) setIsLoading(false)
      }
    }

    void load()
    return () => { mounted = false }
  }, [])

  const saveProgress = useCallback(async (newProgress: ProgressData) => {
    const normalized = normalizeProgress(newProgress)
    progressRef.current = normalized
    setProgress(normalized)
    try {
      await window.electronAPI?.saveProgress(normalized)
    } catch (error) {
      console.error('Не удалось сохранить прогресс:', error)
    }
  }, [])

  const markLessonComplete = useCallback(async (lessonId: number, score: number) => {
    if (!course.some((lesson) => lesson.id === lessonId)) return
    const current = progressRef.current
    const safeScore = Math.max(0, Math.min(100, Math.round(Number.isFinite(score) ? score : 0)))
    const updated: ProgressData = {
      ...current,
      completedLessons: current.completedLessons.includes(lessonId)
        ? current.completedLessons
        : [...current.completedLessons, lessonId],
      scores: { ...current.scores, [lessonId]: Math.max(current.scores[lessonId] ?? 0, safeScore) }
    }

    const stats = calculateStats(updated)
    const newlyUnlocked = achievements.filter(
      (achievement) => !current.unlockedAchievements.includes(achievement.id) && achievement.condition(stats)
    )
    updated.unlockedAchievements = [...current.unlockedAchievements, ...newlyUnlocked.map((achievement) => achievement.id)]

    if (newlyUnlocked.length) setAchievementQueue((queue) => [...queue, ...newlyUnlocked])
    await saveProgress(updated)
  }, [saveProgress])

  const selectLesson = useCallback(async (lessonId: number) => {
    if (!course.some((lesson) => lesson.id === lessonId)) return
    await saveProgress({ ...progressRef.current, activeLessonId: lessonId })
  }, [saveProgress])

  const isLessonCompleted = useCallback((lessonId: number) => {
    return progress.completedLessons.includes(lessonId)
  }, [progress.completedLessons])

  const getLessonScore = useCallback((lessonId: number) => {
    return progress.scores[lessonId] ?? 0
  }, [progress.scores])

  const stats = useMemo(() => calculateStats(progress), [progress])
  const dismissAchievement = useCallback(() => setAchievementQueue((queue) => queue.slice(1)), [])

  return {
    progress,
    stats,
    isLoading,
    markLessonComplete,
    isLessonCompleted,
    getLessonScore,
    saveProgress,
    selectLesson,
    newAchievement: achievementQueue[0] ?? null,
    dismissAchievement
  }
}
