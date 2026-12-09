import { loadPyodide, version as pyodideVersion } from 'pyodide'

const MAX_OUTPUT = 100_000
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<{ type: string; id: number; code?: string; input?: string }>) => void) | null
  postMessage: (message: { type: string; id?: number; stream?: 'stdout' | 'stderr'; text?: string; error?: string }) => void
}

let pyodidePromise: ReturnType<typeof loadPyodide> | null = null

function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v' + pyodideVersion + '/full/'
    }).catch((error: unknown) => {
      pyodidePromise = null
      throw error
    })
  }
  return pyodidePromise
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

scope.onmessage = async ({ data }) => {
  if (data.type === 'initialize') {
    try {
      await getPyodide()
      scope.postMessage({ type: 'ready' })
    } catch (error) {
      scope.postMessage({ type: 'init-error', error: errorMessage(error) })
    }
    return
  }

  if (data.type !== 'run' || typeof data.id !== 'number' || typeof data.code !== 'string') return

  try {
    const pyodide = await getPyodide()
    const inputLines = (data.input ?? '').split(/\r?\n/)
    let inputIndex = 0
    let outputLength = 0
    let outputLimitReported = false
    const write = (stream: 'stdout' | 'stderr', message: string) => {
      const remaining = MAX_OUTPUT - outputLength
      if (remaining > 0) {
        const text = (message + '\n').slice(0, remaining)
        outputLength += text.length
        scope.postMessage({ type: 'output', id: data.id, stream, text })
      }
      if (remaining <= 0 && !outputLimitReported) {
        outputLimitReported = true
        scope.postMessage({ type: 'output', id: data.id, stream: 'stderr', text: '\nВывод ограничен 100 000 символами.\n' })
      }
    }

    pyodide.setStdin({ stdin: () => inputLines[inputIndex++] ?? null })
    pyodide.setStdout({ batched: (message: string) => write('stdout', message) })
    pyodide.setStderr({ batched: (message: string) => write('stderr', message) })

    let error: string | undefined
    try {
      await pyodide.runPythonAsync(data.code)
    } catch (reason) {
      error = errorMessage(reason)
    }
    scope.postMessage({ type: 'done', id: data.id, ...(error ? { error } : {}) })
  } catch (error) {
    scope.postMessage({ type: 'done', id: data.id, error: errorMessage(error) })
  }
}
