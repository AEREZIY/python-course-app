import assert from 'node:assert/strict'
import test from 'node:test'
import type { IpcMainInvokeEvent, WebContents, WebFrameMain } from 'electron'
import { assertTrustedSender, isTrustedRendererUrl } from '../src/main/security'

test('renderer allowlist accepts only the configured development origin and path', () => {
  const previous = process.env.VITE_DEV_SERVER_URL
  process.env.VITE_DEV_SERVER_URL = 'http://127.0.0.1:5173/'
  try {
    assert.equal(isTrustedRendererUrl('http://127.0.0.1:5173/'), true)
    assert.equal(isTrustedRendererUrl('http://127.0.0.1:5173/other'), false)
    assert.equal(isTrustedRendererUrl('http://localhost:5173/'), false)
    assert.equal(isTrustedRendererUrl('https://example.com/'), false)
  } finally {
    if (previous === undefined) delete process.env.VITE_DEV_SERVER_URL
    else process.env.VITE_DEV_SERVER_URL = previous
  }
})

test('IPC sender validation accepts only the trusted main frame', () => {
  const previous = process.env.VITE_DEV_SERVER_URL
  process.env.VITE_DEV_SERVER_URL = 'http://127.0.0.1:5173/'
  try {
    const mainFrame = { url: 'http://127.0.0.1:5173/' } as WebFrameMain
    const trustedEvent = {
      senderFrame: mainFrame,
      sender: { mainFrame } as WebContents
    } as IpcMainInvokeEvent
    assert.doesNotThrow(() => assertTrustedSender(trustedEvent))

    const foreignFrame = { url: 'https://example.com/' } as WebFrameMain
    const untrustedEvent = {
      senderFrame: foreignFrame,
      sender: { mainFrame } as WebContents
    } as IpcMainInvokeEvent
    assert.throws(() => assertTrustedSender(untrustedEvent), /недоверенный источник/)

    const subframeEvent = {
      senderFrame: { url: 'http://127.0.0.1:5173/' } as WebFrameMain,
      sender: { mainFrame } as WebContents
    } as IpcMainInvokeEvent
    assert.throws(() => assertTrustedSender(subframeEvent), /недоверенный источник/)
  } finally {
    if (previous === undefined) delete process.env.VITE_DEV_SERVER_URL
    else process.env.VITE_DEV_SERVER_URL = previous
  }
})
