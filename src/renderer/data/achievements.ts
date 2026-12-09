import { course } from './course'

export interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  condition: (stats: UserStats) => boolean
}

export interface UserStats {
  completedLessons: number
  totalScore: number
  perfectScores: number
  beginnerCompleted: number
  intermediateCompleted: number
  advancedCompleted: number
  streakDays: number
}

const lessonsInLevel = (level: string) => course.filter((lesson) => lesson.level === level).length
const beginnerLessons = lessonsInLevel('beginner')
const intermediateLessons = lessonsInLevel('intermediate')
const advancedLessons = lessonsInLevel('advanced')
const halfwayPoint = Math.ceil(course.length / 2)

export const achievements: Achievement[] = [
  { id: 'first_step', title: 'Первый шаг', description: 'Пройди свой первый урок', icon: '🎯', condition: (stats) => stats.completedLessons >= 1 },
  { id: 'beginner_master', title: 'Первые основы', description: 'Пройди любые 4 урока уровня «Новичок»', icon: '🌱', condition: (stats) => stats.beginnerCompleted >= 4 },
  { id: 'intermediate_master', title: 'Уверенный кодер', description: 'Пройди любые 4 урока среднего уровня', icon: '⚡', condition: (stats) => stats.intermediateCompleted >= 4 },
  { id: 'advanced_master', title: 'Первые шаги в продвинутом Python', description: 'Пройди любые 2 продвинутых урока', icon: '🥷', condition: (stats) => stats.advancedCompleted >= 2 },
  { id: 'perfectionist', title: 'Перфекционист', description: 'Получи 100 баллов за любой урок', icon: '💎', condition: (stats) => stats.perfectScores >= 1 },
  { id: 'half_way', title: 'Пять уроков', description: 'Пройди любые 5 уроков курса', icon: '🏃', condition: (stats) => stats.completedLessons >= 5 },
  { id: 'course_completed', title: 'Десять уроков', description: 'Пройди любые 10 уроков курса', icon: '📚', condition: (stats) => stats.completedLessons >= 10 },
  { id: 'high_scorer', title: 'Отличник', description: 'Набери 700+ баллов суммарно', icon: '🏆', condition: (stats) => stats.totalScore >= 700 },
  { id: 'beginner_graduate', title: 'Новичок завершён', description: `Пройди все ${beginnerLessons} уроков начального уровня`, icon: '🌿', condition: (stats) => stats.beginnerCompleted >= beginnerLessons },
  { id: 'intermediate_graduate', title: 'Средний уровень завершён', description: `Пройди все ${intermediateLessons} уроков среднего уровня`, icon: '🚀', condition: (stats) => stats.intermediateCompleted >= intermediateLessons },
  { id: 'advanced_graduate', title: 'Продвинутый уровень завершён', description: `Пройди все ${advancedLessons} продвинутых уроков`, icon: '🥷', condition: (stats) => stats.advancedCompleted >= advancedLessons },
  { id: 'course_halfway', title: 'Половина пути', description: `Пройди половину курса — ${halfwayPoint} уроков`, icon: '🧭', condition: (stats) => stats.completedLessons >= halfwayPoint },
  { id: 'course_graduate', title: 'Выпускник', description: `Пройди все ${course.length} уроков курса`, icon: '🎓', condition: (stats) => stats.completedLessons >= course.length }
]
