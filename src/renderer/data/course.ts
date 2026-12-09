import type { Difficulty, Lesson } from './course/types'
import { beginnerLessons } from './course/beginner'
import { intermediateLessons } from './course/intermediate'
import { advancedLessons } from './course/advanced'

export type { Difficulty, Lesson } from './course/types'

export const course: Lesson[] = [...beginnerLessons, ...intermediateLessons, ...advancedLessons].sort((a, b) => a.id - b.id)


export const levelLabels: Record<Difficulty, string> = {
  beginner: 'Новичок',
  intermediate: 'Средний',
  advanced: 'Продвинутый'
}

export const levelColors: Record<Difficulty, string> = {
  beginner: '#4CAF50',
  intermediate: '#2196F3',
  advanced: '#9C27B0'
}
