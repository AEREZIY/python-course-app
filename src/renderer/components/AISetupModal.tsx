import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Cloud, Cpu, Download, Eye, EyeOff, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react'

type Choice = 'openai' | 'qwen-small' | 'qwen-balanced'

type AISetupModalProps = {
  isOpen: boolean
  isFirstRun: boolean
  currentSettings: PublicAISettings
  onClose: () => void
  onConfigured: (settings: PublicAISettings) => void
  onSkipped: (settings: PublicAISettings) => void
}

const AISetupModal = ({ isOpen, isFirstRun, currentSettings, onClose, onConfigured, onSkipped }: AISetupModalProps) => {
  const [choice, setChoice] = useState<Choice>('openai')
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState<AISetupProgress | null>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const busyRef = useRef(isBusy)
  const onCloseRef = useRef(onClose)
  busyRef.current = isBusy
  onCloseRef.current = onClose

  useEffect(() => {
    if (!isOpen) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusTimer = window.setTimeout(() => {
      const selectedChoice = dialogRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
      const keyInput = dialogRef.current?.querySelector<HTMLInputElement>('#openai-api-key')
      ;(keyInput ?? selectedChoice)?.focus()
    }, 0)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isFirstRun && !busyRef.current) {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus()
    }
  }, [isFirstRun, isOpen])

  useEffect(() => {
    if (!isOpen) return
    setChoice(currentSettings.provider === 'ollama'
      ? currentSettings.model === 'qwen3.5:4b' ? 'qwen-balanced' : 'qwen-small'
      : 'openai')
    setApiKey('')
    setShowKey(false)
    setError('')
    setProgress(null)
  }, [currentSettings.model, currentSettings.provider, isOpen])

  const handleOpenAI = async () => {
    setError('')
    setIsBusy(true)
    try {
      const settings = await window.electronAPI.configureOpenAI(apiKey)
      setApiKey('')
      setShowKey(false)
      onConfigured(settings)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setIsBusy(false)
    }
  }

  const handleLocalSetup = async () => {
    const model = choice === 'qwen-small' ? 'qwen3.5:2b' : 'qwen3.5:4b'
    setError('')
    setIsBusy(true)
    setProgress({ stage: 'install', message: 'Подготавливаю локальный ИИ…', percent: 0 })
    const unsubscribe = window.electronAPI.onAISetupProgress(setProgress)
    try {
      const settings = await window.electronAPI.setupLocalAI(model)
      onConfigured(settings)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      unsubscribe()
      setIsBusy(false)
    }
  }

  const handleSkip = async () => {
    setError('')
    setIsBusy(true)
    try {
      onSkipped(await window.electronAPI.skipAISetup())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setIsBusy(false)
    }
  }

  const handleClose = () => {
    if (!isBusy && !isFirstRun) onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className="modal-backdrop ai-setup-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={handleClose}>
          <motion.section
            ref={dialogRef}
            className="ai-setup-modal"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-setup-title"
          >
            <header className="ai-setup-header">
              <span className="ai-setup-mark"><Sparkles size={20} /></span>
              <div>
                <span className="ai-setup-kicker">ИИ-МЕНТОР</span>
                <h2 id="ai-setup-title">Выбери помощника для курса</h2>
                <p>Он будет проверять решения и объяснять ошибки.</p>
              </div>
              {!isFirstRun && <button type="button" className="modal-close" onClick={handleClose} aria-label="Закрыть настройку ИИ"><X size={18} /></button>}
            </header>

            <div className="ai-setup-content">
              <div className="ai-choice-grid" role="group" aria-label="Вариант ИИ-ментора">
                <button type="button" aria-pressed={choice === 'openai'} className={`ai-choice-card${choice === 'openai' ? ' is-selected' : ''}`} onClick={() => { setChoice('openai'); setError('') }} disabled={isBusy}>
                  <span className="ai-choice-icon"><Cloud size={19} /></span><span className="ai-choice-title">OpenAI API</span><span className="ai-choice-description">Лучший разбор кода через облако</span><span className="ai-choice-meta">Нужен ключ · оплата по тарифу API</span>
                  {choice === 'openai' && <Check className="ai-choice-check" size={16} />}
                </button>
                <button type="button" aria-pressed={choice === 'qwen-small'} className={`ai-choice-card${choice === 'qwen-small' ? ' is-selected' : ''}`} onClick={() => { setChoice('qwen-small'); setError('') }} disabled={isBusy}>
                  <span className="ai-choice-icon"><Cpu size={19} /></span><span className="ai-choice-title">Qwen 3.5 · 2B</span><span className="ai-choice-description">Локально, быстрее на обычном ПК</span><span className="ai-choice-meta">Скачивание около 3 ГБ</span>
                  {choice === 'qwen-small' && <Check className="ai-choice-check" size={16} />}
                </button>
                <button type="button" aria-pressed={choice === 'qwen-balanced'} className={`ai-choice-card${choice === 'qwen-balanced' ? ' is-selected' : ''}`} onClick={() => { setChoice('qwen-balanced'); setError('') }} disabled={isBusy}>
                  <span className="ai-choice-icon"><Sparkles size={19} /></span><span className="ai-choice-title">Qwen 3.5 · 4B</span><span className="ai-choice-description">Локально, качество выше</span><span className="ai-choice-meta">Скачивание около 4 ГБ</span>
                  {choice === 'qwen-balanced' && <Check className="ai-choice-check" size={16} />}
                </button>
              </div>

              {choice === 'openai' ? (
                <div className="ai-setup-form">
                  <label className="ai-key-label" htmlFor="openai-api-key">API-ключ OpenAI</label>
                  <div className="ai-key-input-wrap">
                    <input id="openai-api-key" type={showKey ? 'text' : 'password'} autoComplete="off" spellCheck={false} aria-describedby="openai-key-note" placeholder="sk-…" value={apiKey} onChange={(event) => setApiKey(event.target.value)} disabled={isBusy} />
                    <button type="button" className="ai-key-visibility" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? 'Скрыть ключ' : 'Показать ключ'} disabled={isBusy}>{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  </div>
                  <div id="openai-key-note" className="ai-setup-inline-note"><ShieldCheck size={15} /><span>Ключ шифруется системным хранилищем Windows и не записывается в папку проекта.</span></div>
                  <div className="ai-setup-actions">
                    <button type="button" className="ai-primary-button" onClick={() => void handleOpenAI()} disabled={isBusy || !apiKey.trim()}>{isBusy ? <><Loader2 size={16} className="spin" />Проверяю ключ…</> : 'Проверить и сохранить ключ'}</button>
                    <button type="button" className="ai-text-button" onClick={() => void window.electronAPI.openExternal('https://platform.openai.com/api-keys')} disabled={isBusy}>Создать API-ключ</button>
                  </div>
                </div>
              ) : (
                <div className="ai-setup-form local-setup-form">
                  <div className="ai-local-summary"><Download size={18} /><span><strong>{choice === 'qwen-small' ? 'Qwen 3.5 · 2B' : 'Qwen 3.5 · 4B'}</strong><small>Установлю Ollama, если её ещё нет, и загружу выбранную модель. Код останется на компьютере.</small></span></div>
                  {isBusy && progress && <div className="ai-download-progress"><div><span>{progress.message}</span><span>{typeof progress.percent === 'number' ? `${progress.percent}%` : ''}</span></div><div className="ai-download-track"><span style={{ width: `${Math.max(4, progress.percent ?? 12)}%` }} /></div></div>}
                  <div className="ai-setup-actions">
                    <button type="button" className="ai-primary-button" onClick={() => void handleLocalSetup()} disabled={isBusy}>{isBusy ? <><Loader2 size={16} className="spin" />Подготавливаю модель…</> : <><Download size={16} />Установить и скачать</>}</button>
                    <button type="button" className="ai-text-button" onClick={() => void window.electronAPI.openExternal('https://ollama.com/download/windows')} disabled={isBusy}>Скачать Ollama отдельно</button>
                  </div>
                </div>
              )}

              {error && <div className="ai-setup-error" role="alert">{error}</div>}
            </div>

            <footer className="ai-setup-footer">
              <span>{currentSettings.configured ? `Сейчас подключено: ${currentSettings.provider === 'openai' ? 'OpenAI API' : currentSettings.model}` : 'ИИ можно настроить позже в разделе «Настройки».'}</span>
              {isFirstRun ? <button type="button" className="ai-text-button" onClick={() => void handleSkip()} disabled={isBusy}>Продолжить без ИИ</button> : <button type="button" className="ai-text-button" onClick={handleClose} disabled={isBusy}>Закрыть</button>}
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default AISetupModal
