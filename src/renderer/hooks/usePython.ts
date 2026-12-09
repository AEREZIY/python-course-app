import { useCallback, useEffect, useRef, useState } from 'react'

type WorkerResponse = {
  type: 'ready' | 'init-error' | 'output' | 'done'
  id?: number
  stream?: 'stdout' | 'stderr'
  text?: string
  error?: string
}
type PendingRun = {
  output: string
  stderr: string
  timer: ReturnType<typeof setTimeout>
  resolve: (result: { output: string; error: string | null }) => void
}

const EXECUTION_TIMEOUT_MS = 15_000

export function usePython() {
  const workerRef = useRef<Worker | null>(null)
  const pendingRef = useRef(new Map<number, PendingRun>())
  const nextRequestIdRef = useRef(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    let mounted = true
    setIsLoading(true)
    setError(null)

    const worker = new Worker(new URL('../workers/python.worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker

    const finishPendingRuns = (message: string) => {
      for (const [id, pending] of pendingRef.current) {
        clearTimeout(pending.timer)
        pending.resolve({ output: pending.output.trimEnd(), error: message })
        pendingRef.current.delete(id)
      }
    }

    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (!mounted) return
      if (data.type === 'ready') {
        setError(null)
        setIsLoading(false)
        return
      }
      if (data.type === 'init-error') {
        setError(data.error || 'Не удалось загрузить Python.')
        setIsLoading(false)
        return
      }
      if (typeof data.id !== 'number') return
      const pending = pendingRef.current.get(data.id)
      if (!pending) return
      if (data.type === 'output' && typeof data.text === 'string') {
        if (data.stream === 'stderr') pending.stderr += data.text
        else pending.output += data.text
        return
      }
      if (data.type === 'done') {
        clearTimeout(pending.timer)
        pendingRef.current.delete(data.id)
        pending.resolve({
          output: pending.output.trimEnd(),
          error: data.error || pending.stderr.trim() || null
        })
      }
    }

    worker.onerror = (event) => {
      if (!mounted) return
      const message = event.message || 'Ошибка рабочего процесса Python.'
      setError(message)
      setIsLoading(false)
      finishPendingRuns(message)
    }
    worker.onmessageerror = () => {
      if (!mounted) return
      const message = 'Не удалось прочитать ответ интерпретатора Python.'
      setError(message)
      setIsLoading(false)
      finishPendingRuns(message)
    }
    worker.postMessage({ type: 'initialize' })

    return () => {
      mounted = false
      worker.terminate()
      if (workerRef.current === worker) workerRef.current = null
      for (const [id, pending] of pendingRef.current) {
        clearTimeout(pending.timer)
        pending.resolve({ output: pending.output.trimEnd(), error: 'Запуск Python прерван.' })
        pendingRef.current.delete(id)
      }
    }
  }, [retryToken])

  const retry = useCallback(() => setRetryToken((current) => current + 1), [])

  const runCode = useCallback((code: string, standardInput = ''): Promise<{ output: string; error: string | null }> => {
    const worker = workerRef.current
    if (!worker || isLoading || error) {
      return Promise.resolve({ output: '', error: 'Python ещё загружается. Подожди немного.' })
    }

    const id = ++nextRequestIdRef.current
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        const pending = pendingRef.current.get(id)
        if (!pending) return
        pendingRef.current.delete(id)
        pending.resolve({
          output: pending.output.trimEnd(),
          error: 'Программа выполнялась дольше 15 секунд и была остановлена.'
        })
        worker.terminate()
        if (workerRef.current === worker) workerRef.current = null
        for (const [pendingId, other] of pendingRef.current) {
          clearTimeout(other.timer)
          other.resolve({ output: other.output.trimEnd(), error: 'Интерпретатор перезапущен после превышения времени.' })
          pendingRef.current.delete(pendingId)
        }
        setRetryToken((current) => current + 1)
      }, EXECUTION_TIMEOUT_MS)
      pendingRef.current.set(id, { output: '', stderr: '', timer, resolve })
      worker.postMessage({ type: 'run', id, code, input: standardInput })
    })
  }, [error, isLoading])

  return { isLoading, error, runCode, retry }
}
