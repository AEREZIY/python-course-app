import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, Sparkles, X } from 'lucide-react'

type SettingsModalProps = {
  isOpen: boolean
  onClose: () => void
  editorFontSize: number
  onEditorFontSizeChange: (size: number) => void
  animationsEnabled: boolean
  onAnimationsChange: (enabled: boolean) => void
  aiConfigured: boolean
  aiSummary: string
  onConfigureAI: () => void
}

const SettingsModal = ({
  isOpen,
  onClose,
  editorFontSize,
  onEditorFontSizeChange,
  animationsEnabled,
  onAnimationsChange,
  aiConfigured,
  aiSummary,
  onConfigureAI
}: SettingsModalProps) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
        <motion.section
          className="settings-modal"
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.18 }}
          onClick={(event) => event.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
        >
          <header className="modal-header">
            <h2 id="settings-modal-title">Настройки</h2>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Закрыть настройки"><X size={18} /></button>
          </header>
          <div className="settings-list">
            <div className="setting-row ai-setting-row">
              <div className="ai-setting-info"><span className="ai-setting-icon"><Sparkles size={17} /></span><span><strong>ИИ-ментор</strong><span>{aiSummary}</span></span></div>
              <button type="button" className="settings-ai-button" onClick={onConfigureAI}>{aiConfigured ? 'Изменить' : 'Настроить'}</button>
            </div>
            <div className="setting-row">
              <div><strong>Размер текста в редакторе</strong><span>Настрой размер кода под себя</span></div>
              <div className="font-size-control">
                <button type="button" onClick={() => onEditorFontSizeChange(Math.max(12, editorFontSize - 1))} disabled={editorFontSize <= 12} aria-label="Уменьшить шрифт"><Minus size={14} /></button>
                <output>{editorFontSize}px</output>
                <button type="button" onClick={() => onEditorFontSizeChange(Math.min(22, editorFontSize + 1))} disabled={editorFontSize >= 22} aria-label="Увеличить шрифт"><Plus size={14} /></button>
              </div>
            </div>
            <label className="setting-row setting-toggle">
              <span><strong>Плавные переходы</strong><span>Анимация при переключении уроков</span></span>
              <input type="checkbox" checked={animationsEnabled} onChange={(event) => onAnimationsChange(event.target.checked)} />
            </label>
          </div>
        </motion.section>
      </motion.div>
    )}
  </AnimatePresence>
)

export default SettingsModal
