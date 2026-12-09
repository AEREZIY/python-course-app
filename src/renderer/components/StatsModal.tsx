import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Award, Flame, Target, Trophy, X } from 'lucide-react'
import { achievements, type UserStats } from '../data/achievements'
import { course } from '../data/course'

type StatsModalProps = {
  isOpen: boolean
  onClose: () => void
  stats: UserStats
  unlockedAchievements: string[]
}

const StatsModal = ({ isOpen, onClose, stats, unlockedAchievements }: StatsModalProps) => {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.section
            className="stats-modal"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stats-modal-title"
          >
            <header className="modal-header">
              <h2 id="stats-modal-title"><Trophy size={21} />Твоя статистика</h2>
              <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть статистику"><X size={18} /></button>
            </header>

            <div className="stats-summary">
              <article className="stat-card"><Target size={20} /><strong>{stats.completedLessons}/{course.length}</strong><span>уроков пройдено</span></article>
              <article className="stat-card"><Flame size={20} /><strong>{stats.totalScore}</strong><span>баллов набрано</span></article>
              <article className="stat-card"><Award size={20} /><strong>{stats.perfectScores}</strong><span>идеальных оценок</span></article>
            </div>

            <div className="achievement-list">
              <div className="achievement-list-heading"><span>ДОСТИЖЕНИЯ</span><span>{unlockedAchievements.length}/{achievements.length}</span></div>
              <div className="achievement-grid">
                {achievements.map((achievement) => {
                  const isUnlocked = unlockedAchievements.includes(achievement.id)
                  return (
                    <article className={`achievement-card${isUnlocked ? ' is-unlocked' : ''}`} key={achievement.id}>
                      <span className="achievement-card-icon" aria-hidden="true">{achievement.icon}</span>
                      <span className="achievement-card-copy"><strong>{achievement.title}</strong><small>{achievement.description}</small></span>
                      {isUnlocked && <CheckMark />}
                    </article>
                  )
                })}
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const CheckMark = () => <span className="achievement-unlocked-mark" aria-label="Разблокировано">✓</span>

export default StatsModal
