import { pathToFileURL } from 'url'
import { join } from 'path'
import type { IpcMainInvokeEvent } from 'electron'

export function isTrustedRendererUrl(candidate: string) {
  try {
    const actual = new URL(candidate)
    const devServerUrl = process.env.VITE_DEV_SERVER_URL
    if (devServerUrl) {
      const expected = new URL(devServerUrl)
      return actual.origin === expected.origin && actual.pathname === expected.pathname
    }

    const expected = new URL(pathToFileURL(join(__dirname, '../index.html')).href)
    return actual.protocol === 'file:'
      && actual.host === expected.host
      && actual.pathname === expected.pathname
  } catch {
    return false
  }
}

export function assertTrustedSender(event: IpcMainInvokeEvent) {
  const frame = event.senderFrame
  if (!frame || frame !== event.sender.mainFrame || !isTrustedRendererUrl(frame.url)) {
    throw new Error('Запрос отклонён: недоверенный источник приложения.')
  }
}
