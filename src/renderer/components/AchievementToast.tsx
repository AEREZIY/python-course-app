import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trophy, X } from 'lucide-react'
import type { Achievement } from '../data/achievements'

type AchievementToastProps = {
  achievement: Achievement | null
  onDismiss: () => void
}

const AchievementToast = ({ achievement, onDismiss }: AchievementToastProps) => {
  useEffect(() => {
    if (!achievement) return
    const timer = window.setTimeout(onDismiss, 5000)
    return () => window.clearTimeout(timer)
  }, [achievement, onDismiss])

  return (
    <AnimatePresence>
      {achievement && (
        <motion.aside
          className="achievement-toast"
          initial={{ opacity: 0, y: -28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          role="status"
          aria-live="polite"
        >
          <span className="achievement-toast-icon" aria-hidden="true">{achievement.icon}</span>
          <div className="achievement-toast-copy">
            <span className="achievement-toast-kicker"><Trophy size={13} />ДОСТИЖЕНИЕ РАЗБЛОКИРОВАНО</span>
            <strong>{achievement.title}</strong>
            <span>{achievement.description}</span>
          </div>
          <button type="button" className="achievement-toast-close" onClick={onDismiss} aria-label="Закрыть уведомление">
            <X size={15} />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

export default AchievementToast
