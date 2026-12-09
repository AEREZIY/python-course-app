import { useCallback, useEffect, useState } from 'react'
import { loadPyodide, version as pyodideVersion, type PyodideInterface } from 'pyodide'

let pyodidePromise: Promise<PyodideInterface> | null = null

function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = loadPyodide({
      indexURL: `https://cdn.jsdelivr.net/pyodide/v${pyodideVersion}/full/`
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

export function usePython() {
  const [pyodide, setPyodide] = useState<PyodideInterface | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    let mounted = true
    setIsLoading(true)
    setError(null)

    void getPyodide()
      .then((runtime) => {
        if (mounted) setPyodide(runtime)
      })
      .catch((reason: unknown) => {
        if (mounted) setError(errorMessage(reason))
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })

    return () => { mounted = false }
  }, [retryToken])

  const retry = useCallback(() => {
    pyodidePromise = null
    setPyodide(null)
    setRetryToken((current) => current + 1)
  }, [])

  const runCode = useCallback(async (code: string, standardInput = ''): Promise<{ output: string; error: string | null }> => {
    if (!pyodide) return { output: '', error: 'Python ещё загружается. Подожди немного.' }

    let output = ''
    let stderr = ''
    const inputLines = standardInput.split(/\r?\n/)
    let inputIndex = 0
    pyodide.setStdin({ stdin: () => inputLines[inputIndex++] ?? null })
    pyodide.setStdout({ batched: (message: string) => { output += `${message}\n` } })
    pyodide.setStderr({ batched: (message: string) => { stderr += `${message}\n` } })

    try {
      await pyodide.runPythonAsync(code)
      return { output: output.trimEnd(), error: stderr.trim() || null }
    } catch (reason: unknown) {
      return { output: output.trimEnd(), error: errorMessage(reason) }
    }
  }, [pyodide])

  return { pyodide, isLoading, error, runCode, retry }
}
