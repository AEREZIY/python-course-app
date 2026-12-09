import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, CircleHelp, Loader2, Play, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react'
import { course, levelColors, levelLabels, type Lesson } from '../data/course'
import { usePython } from '../hooks/usePython'
import { checkSolution, type AIResponse } from '../services/aiService'
import FeedbackPanel from './FeedbackPanel'

type LessonViewProps = {
  lesson: Lesson
  isCompleted: boolean
  score: number
  editorFontSize: number
  aiConfigured: boolean
  onConfigureAI: () => void
  hasPrevious: boolean
  hasNext: boolean
  onComplete: (score: number) => void
  onPrevious: () => void
  onNext: () => void
}

const LessonView = ({ lesson, isCompleted, score, editorFontSize, aiConfigured, onConfigureAI, hasPrevious, hasNext, onComplete, onPrevious, onNext }: LessonViewProps) => {
  const lessonNumber = course.findIndex((item) => item.id === lesson.id) + 1
  const [code, setCode] = useState(lesson.starterCode)
  const [testInput, setTestInput] = useState(lesson.sampleInput ?? '')
  const [output, setOutput] = useState('')
  const [runError, setRunError] = useState<string | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [aiResponse, setAiResponse] = useState<AIResponse | null>(null)
  const [isAiLoading, setIsAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const aiRequestId = useRef(0)
  const { isLoading: isPyLoading, error: pyError, runCode, retry } = usePython()

  useEffect(() => {
    aiRequestId.current += 1
    setCode(lesson.starterCode)
    setTestInput(lesson.sampleInput ?? '')
    setOutput('')
    setRunError(null)
    setAiResponse(null)
    setAiError(null)
    setIsAiLoading(false)
  }, [lesson.id, lesson.starterCode])

  const handleCodeChange = (value: string) => {
    setCode(value)
    aiRequestId.current += 1
    setAiResponse(null)
    setAiError(null)
    setIsAiLoading(false)
  }

  const handleTestInputChange = (value: string) => {
    setTestInput(value)
    aiRequestId.current += 1
    setAiResponse(null)
    setAiError(null)
    setIsAiLoading(false)
  }

  const handleRunCode = async () => {
    if (isPyLoading || pyError || isRunning || isAiLoading) return
    aiRequestId.current += 1
    setAiResponse(null)
    setAiError(null)
    setIsRunning(true)
    setOutput('')
    setRunError(null)
    try {
      const result = await runCode(code, testInput)
      setOutput(result.output)
      setRunError(result.error)
    } catch (error) {
      setRunError(error instanceof Error ? error.message : String(error))
    } finally {
      setIsRunning(false)
    }
  }

  const handleCheckSolution = async () => {
    if (!aiConfigured) {
      onConfigureAI()
      return
    }
    if (isPyLoading || pyError || isRunning || isAiLoading) return

    const requestId = ++aiRequestId.current
    setIsAiLoading(true)
    setAiError(null)
    setAiResponse(null)
    setIsRunning(true)

    let result: { output: string; error: string | null }
    try {
      result = await runCode(code, testInput)
      if (aiRequestId.current !== requestId) return
      setOutput(result.output)
      setRunError(result.error)
    } catch (error) {
      if (aiRequestId.current === requestId) {
        setAiError(`Не удалось выполнить код: ${error instanceof Error ? error.message : String(error)}`)
        setIsAiLoading(false)
      }
      return
    } finally {
      setIsRunning(false)
    }

    if (aiRequestId.current !== requestId) return

    try {
      const response = await checkSolution({
        task: lesson.task,
        code,
        input: testInput,
        output: result.output,
        error: result.error
      })
      if (aiRequestId.current === requestId) {
        setAiResponse(response)
        if (response.is_correct && response.score >= 70) onComplete(response.score)
      }
    } catch (error) {
      if (aiRequestId.current === requestId) {
        setAiError(error instanceof Error ? error.message : String(error))
      }
    } finally {
      if (aiRequestId.current === requestId) setIsAiLoading(false)
    }
  }

  const isBusy = isPyLoading || isRunning || isAiLoading
  const hasError = Boolean(pyError || runError)

  return (
    <div className="lesson-page">
      <section className="lesson-intro">
        <div className="lesson-intro-copy">
          <div className="lesson-eyebrow"><span className="eyebrow-line" style={{ background: levelColors[lesson.level] }} />УРОК {String(lessonNumber).padStart(2, '0')} <span className="eyebrow-separator">/</span> <span style={{ color: levelColors[lesson.level] }}>{levelLabels[lesson.level].toUpperCase()}</span></div>
          <h1>{lesson.title}</h1>
          <p>{lesson.description}</p>
        </div>
        <div className="lesson-intro-meta"><span className="duration-pill"><CircleHelp size={14} />{lesson.duration}</span><div className="lesson-step-indicator"><span>{String(lessonNumber).padStart(2, '0')}</span><span className="step-divider" />{String(course.length).padStart(2, '0')}</div></div>
      </section>

      <section className="lesson-workspace" aria-label="Материалы урока и редактор кода">
        <div className="editor-column">
          <div className="editor-topline">
            <div className="editor-file"><span className="python-file-icon">Py</span><span>main.py</span><span className="file-unsaved" aria-label="Есть несохранённые изменения">●</span></div>
            <div className="editor-actions"><span className="editor-language">Python 3</span><button type="button" className="editor-reset" onClick={() => { setCode(lesson.starterCode); setOutput(''); setRunError(null); setAiResponse(null); setAiError(null); aiRequestId.current += 1 }} aria-label="Восстановить пример кода" title="Восстановить пример"><RotateCcw size={14} /></button><button type="button" className="run-button" onClick={handleRunCode} disabled={isBusy || Boolean(pyError)}><span className="run-icon">{isPyLoading || isRunning ? <Loader2 size={14} className="spin" /> : <Play size={14} fill="currentColor" />}</span>{isPyLoading ? 'Загрузка Python…' : isRunning ? 'Выполняется…' : 'Запустить'}</button><button type="button" className="ai-check-button" onClick={handleCheckSolution} disabled={aiConfigured && (isBusy || Boolean(pyError))}><ShieldCheck size={14} />{isAiLoading ? 'Проверяем…' : aiConfigured ? 'Проверить задание' : 'Настроить ИИ'}</button></div>
          </div>
          <div className="monaco-frame">
            <Editor
              height="100%"
              language="python"
              value={code}
              onChange={(value) => handleCodeChange(value ?? '')}
              theme="vs-dark"
              options={{
                fontSize: editorFontSize,
                fontFamily: '"Cascadia Code", Consolas, monospace',
                lineHeight: 23,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 19, bottom: 18 },
                lineNumbersMinChars: 3,
                renderLineHighlight: 'all',
                scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
                tabSize: 4,
                wordWrap: 'on'
              }}
            />
          </div>
          <div className="editor-status"><span><span className={`status-dot${isPyLoading ? ' is-loading' : ''}`} />{isPyLoading ? 'Загрузка интерпретатора' : pyError ? 'Python недоступен' : isRunning ? 'Выполняется код' : 'Python готов'}</span><span>Строк: {code.split('\n').length}</span></div>
        </div>

        <div className="lesson-side-column">
          <aside className="lesson-notes">
            <div className="task-panel-heading">
              <div className="notes-heading-icon"><Sparkles size={15} /></div>
              <span className="feedback-label">ЗАДАНИЕ</span>
              <span className="task-panel-level" style={{ color: levelColors[lesson.level] }}>{levelLabels[lesson.level]}</span>
            </div>
            <p className="lesson-task-copy">{lesson.task}</p>
            <details className="lesson-hints">
              <summary>Подсказки к заданию</summary>
              <ul>{lesson.hints.map((hint) => <li key={hint}>{hint}</li>)}</ul>
            </details>
            {isPyLoading && <div className="hint-card is-loading-hint"><Loader2 size={15} className="spin" /><span>Первый запуск загружает интерпретатор Python (~30 МБ).</span></div>}
            <div className="lesson-completion">
              {isCompleted ? <span className="completed-label"><CheckCircle2 size={16} />Урок завершён · {score}/100</span> : <button type="button" className="complete-button" onClick={() => onComplete(score)}><Check size={15} />Отметить как пройденный</button>}
            </div>
          </aside>
          <FeedbackPanel response={aiResponse} isLoading={isAiLoading} error={aiError} aiConfigured={aiConfigured} onConfigureAI={onConfigureAI} />
        </div>
      </section>

      <section className={`output-panel${lesson.sampleInput !== undefined ? ' has-input' : ''}`} aria-live="polite" aria-label="Вывод программы">
        <div className="output-heading"><div className="output-title"><span className={`output-state-icon${hasError ? ' has-error' : output ? ' has-run' : ''}`}>{hasError ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}</span><span>ВЫВОД ПРОГРАММЫ</span></div><span className="output-shell-label">PYTHON · WASM</span></div>
        {lesson.sampleInput !== undefined && (
          <label className="program-input">
            <span>ВХОДНЫЕ ДАННЫЕ</span>
            <textarea value={testInput} onChange={(event) => handleTestInputChange(event.target.value)} rows={1} aria-label="Входные данные для input()" />
          </label>
        )}
        {pyError ? (
          <div className="output-error-state"><pre>{`Не удалось загрузить Python:\n${pyError}`}</pre><button type="button" className="retry-button" onClick={retry}>Повторить загрузку</button></div>
        ) : (
          <pre className={hasError ? 'output-message is-error' : output ? 'output-message' : 'output-placeholder'}>{runError ? `${runError}${output ? `\n\nВывод до ошибки:\n${output}` : ''}` : output || (isPyLoading ? 'Загружается Python-интерпретатор…' : 'Нажми «Запустить», чтобы увидеть результат.')}</pre>
        )}
      </section>

      <nav className="lesson-navigation" aria-label="Навигация по урокам">
        <button type="button" className="lesson-nav-button" onClick={onPrevious} disabled={!hasPrevious}><ArrowLeft size={15} />Предыдущий урок</button>
        <span>УРОК {lessonNumber} ИЗ {course.length}</span>
        <button type="button" className="lesson-nav-button is-next" onClick={onNext} disabled={!hasNext}>Следующий урок<ArrowRight size={15} /></button>
      </nav>
    </div>
  )
}

export default LessonView
