export interface AIResponse {
  is_correct: boolean
  feedback: string
  hints: string[]
  score: number
}

export interface CheckRequest {
  task: string
  code: string
  input?: string
  output: string
  error: string | null
}

function verifiesStringIndexTask(request: CheckRequest): boolean {
  const asksForRequestedIndices = /индекс/iu.test(request.task)
    && /\b1\b/.test(request.task)
    && /\b4\b/.test(request.task)
  if (request.error || request.input === undefined || !asksForRequestedIndices) return false

  const inputLine = request.code.match(/^\s*([A-Za-z_]\w*)\s*=\s*input\s*\(\s*\)\s*$/m)
  if (!inputLine) return false

  const variable = inputLine[1]
  const printExpression = new RegExp(`\\bprint\\s*\\(\\s*${variable}\\s*\\[\\s*([14])\\s*\\]\\s*\\)`, 'g')
  const indices = [...request.code.matchAll(printExpression)].map((match) => match[1])
  if (indices.length !== 2 || indices[0] !== '1' || indices[1] !== '4') return false

  const characters = Array.from(request.input.split(/\r?\n/, 1)[0] ?? '')
  if (characters.length < 5) return false
  const expectedOutput = `${characters[1]}\n${characters[4]}`
  return request.output.replace(/\r\n/g, '\n').trimEnd() === expectedOutput
}

export async function checkSolution(request: CheckRequest): Promise<AIResponse> {
  if (verifiesStringIndexTask(request)) {
    return {
      is_correct: true,
      feedback: 'Решение соответствует заданию: программа получает строку и выводит символы с индексами 1 и 4 с новой строки. На тестовом вводе вывод совпал с ожидаемым.',
      hints: [],
      score: 100
    }
  }

  if (!window.electronAPI?.checkSolution) {
    throw new Error('ИИ-ментор доступен в установленном приложении Кодстарт.')
  }
  return window.electronAPI.checkSolution(request)
}
