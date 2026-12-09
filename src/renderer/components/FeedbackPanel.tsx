import { CheckCircle2, Lightbulb, Loader2, Trophy, XCircle } from 'lucide-react'
import type { AIResponse } from '../services/aiService'

type FeedbackPanelProps = {
  response: AIResponse | null
  isLoading: boolean
  error: string | null
  aiConfigured: boolean
  onConfigureAI: () => void
}

const FeedbackPanel = ({ response, isLoading, error, aiConfigured, onConfigureAI }: FeedbackPanelProps) => {
  if (isLoading) {
    return (
      <section className="feedback-panel is-loading" aria-live="polite" aria-label="Проверка задания">
        <div className="feedback-panel-title">
          <span className="feedback-panel-icon is-active"><Loader2 size={17} className="spin" /></span>
          <span><strong>ИИ-ментор</strong><small>Анализирует решение</small></span>
        </div>
        <div className="feedback-loading-track"><span /></div>
        <p>Сверяю код с заданием и проверяю результат выполнения.</p>
        <span className="feedback-panel-note">Обычно это занимает 10–30 секунд</span>
      </section>
    )
  }

  if (error) {
    return (
      <section className="feedback-panel" aria-live="polite" aria-label="Ошибка проверки">
        <div className="feedback-heading is-error"><XCircle size={18} /><h3>Не удалось проверить</h3></div>
        <p className="feedback-error">{error}</p>
      </section>
    )
  }

  if (!response) {
    return (
      <section className="feedback-panel is-empty" aria-live="polite" aria-label="Фидбек от ИИ">
        <div className="feedback-panel-title">
          <span className="feedback-panel-icon"><Lightbulb size={17} /></span>
          <span><strong>ИИ-ментор</strong><small>Помощь по коду</small></span>
        </div>
        <div className="feedback-empty-note">
          <p>{aiConfigured ? 'Нажми «Проверить задание», чтобы получить разбор кода и подсказки.' : 'Выбери облачный или локальный ИИ, чтобы получать разбор кода и подсказки.'}</p>
        </div>
        {!aiConfigured && <button type="button" className="feedback-configure-button" onClick={onConfigureAI}>Выбрать ИИ-ментора</button>}
        <div className="feedback-capabilities"><span>Оценка</span><span>Разбор</span><span>Подсказки</span></div>
        <span className="feedback-panel-note"><span className="status-dot" />{aiConfigured ? 'ИИ-ментор готов' : 'Настройка доступна в любой момент'}</span>
      </section>
    )
  }

  const scoreColor = response.score >= 80 ? 'good' : response.score >= 50 ? 'medium' : 'low'

  return (
    <section className="feedback-panel" aria-live="polite" aria-label="Результат проверки задания">
      <div className={`feedback-heading${response.is_correct ? ' is-correct' : ' is-error'}`}>
        {response.is_correct ? <CheckCircle2 size={19} /> : <XCircle size={19} />}
        <h3>{response.is_correct ? 'Задание выполнено!' : 'Нужно доработать'}</h3>
      </div>

      <div className={`feedback-score ${scoreColor}`}>
        <Trophy size={21} />
        <div><span>ОЦЕНКА</span><strong>{response.score}<small>/100</small></strong></div>
      </div>

      <div className="feedback-comment">
        <span className="feedback-label">КОММЕНТАРИЙ МЕНТОРА</span>
        <p>{response.feedback}</p>
      </div>

      {response.hints.length > 0 && (
        <div className="feedback-hints">
          <span className="feedback-label">ПОДСКАЗКИ</span>
          {response.hints.map((hint, index) => (
            <div className="feedback-hint" key={`${index}-${hint}`}>
              <Lightbulb size={14} />
              <span>{hint}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default FeedbackPanel
