import { BookOpen, Check, Circle, Code2, GraduationCap, Settings, Trophy } from 'lucide-react'
import { course, levelColors, levelLabels, type Difficulty } from '../data/course'

type SidebarProps = {
  activeLessonId: number
  completedLessonIds: number[]
  scores: Record<number, number>
  onSelectLesson: (id: number) => void
  onOpenStats: () => void
  onOpenSettings: () => void
}

const levelOrder: Difficulty[] = ['beginner', 'intermediate', 'advanced']

const Sidebar = ({ activeLessonId, completedLessonIds, scores, onSelectLesson, onOpenStats, onOpenSettings }: SidebarProps) => {
  const completedCount = course.filter((lesson) => completedLessonIds.includes(lesson.id)).length
  const progress = course.length ? Math.round((completedCount / course.length) * 100) : 0

  return (
    <aside className="sidebar">
      <div className="brand-block">
        <div className="brand-mark"><Code2 size={19} strokeWidth={2.2} /></div>
        <div className="brand-copy"><strong>Код<span>старт</span></strong><small>ПРОГРАММИРОВАНИЕ ПРОСТО</small></div>
      </div>
      <div className="course-card">
        <div className="course-card-icon"><GraduationCap size={17} /></div>
        <div className="course-card-copy"><span>ТВОЙ КУРС</span><strong>Python с нуля</strong></div>
      </div>
      <div className="sidebar-section-heading"><span>ПРОГРАММА</span><span className="lesson-total">{completedCount}/{course.length} пройдено</span></div>
      <nav className="lesson-nav" aria-label="Уроки курса">
        {levelOrder.map((level) => {
          const levelLessons = course.filter((lesson) => lesson.level === level)
          if (!levelLessons.length) return null

          return (
            <div className="course-level-group" key={level}>
              <div className="course-level-heading" style={{ color: levelColors[level] }}>
                <span className="course-level-dot" style={{ background: levelColors[level] }} />
                <span>{levelLabels[level]}</span>
                <span className="course-level-count">{levelLessons.length}</span>
              </div>
              {levelLessons.map((lesson) => {
                const isActive = lesson.id === activeLessonId
                const isComplete = completedLessonIds.includes(lesson.id)

                return (
                  <button
                    className={`lesson-link${isActive ? ' is-active' : ''}${isComplete ? ' is-complete' : ''}`}
                    key={lesson.id}
                    type="button"
                    onClick={() => onSelectLesson(lesson.id)}
                    aria-current={isActive ? 'step' : undefined}
                    style={isActive ? { borderColor: `${levelColors[level]}66` } : undefined}
                  >
                    <span className="lesson-marker" aria-hidden="true">
                      {isComplete ? <Check size={13} /> : isActive ? <BookOpen size={14} /> : <Circle size={12} />}
                    </span>
                    <span className="lesson-link-copy">
                      <span className="lesson-link-title">{course.indexOf(lesson) + 1}. {lesson.title}</span>
                      <span className="lesson-link-meta">{lesson.duration}</span>
                      {isComplete && <span className="lesson-score">★ {scores[lesson.id] ?? 0}/100</span>}
                    </span>
                    {isActive && <span className="active-indicator" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          )
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="progress-heading"><span>ТВОЙ ПРОГРЕСС</span><span>{progress}%</span></div>
        <div className="progress-track" role="progressbar" aria-label="Прогресс курса" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>
        <div className="progress-caption"><Trophy size={14} /><span>{completedCount} из {course.length} уроков завершено</span></div>
        <div className="sidebar-tools">
          <button type="button" onClick={onOpenStats}><Trophy size={14} />Статистика</button>
          <button type="button" onClick={onOpenSettings}><Settings size={14} />Настройки</button>
        </div>
        <div className="sidebar-footer"><div className="avatar">У</div><div className="profile-copy"><strong>Ученик</strong><span>Начинающий разработчик</span></div><div className="sidebar-footer-code">PY</div></div>
      </div>
    </aside>
  )
}

export default Sidebar
