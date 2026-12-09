export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface Lesson {
  id: number
  title: string
  level: Difficulty
  description: string
  task: string
  starterCode: string
  hints: string[]
  duration: string
  sampleInput?: string
}
