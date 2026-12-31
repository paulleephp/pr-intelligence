/**
 * Stubs for the "Ask Claude" panel's tests (S7-T5): the native dialog, the clipboard, the new tab
 * and the prompt route's answers. Each test file mocks '@/app/components/_lib/api' itself (vi.mock
 * is per file).
 */
import { vi } from 'vitest'
import type { AskClaudePromptResult } from '@/types/ui/api'

export const PROMPT = 'Check these findings: R06 in src/hash.ts'

/** A prompt the length given: over MAX_LINK_CHARS it opens Claude empty. */
export const getPromptOfLength = (length: number) => 'x '.repeat(length).slice(0, length)

export const getPromptAnswer = (prompt = PROMPT): AskClaudePromptResult => ({
  ok: true,
  error: null,
  data: { prompt, promptVersion: '7', promptBytes: prompt.length, promptChars: prompt.length },
})

export const getErrorAnswer = (
  error: string | null = 'Too many requests.',
): AskClaudePromptResult => ({ ok: false, error, data: null }) as AskClaudePromptResult

/** A promise and the function that settles it, to hold an answer back. */
export const deferred = <T>() => {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((settle) => {
    resolve = settle
  })
  return { promise, resolve }
}

/**
 * happy-dom's dialog, made to behave like a browser's: showModal() opens it, close() closes it and
 * fires `close`, as Esc does.
 */
export const stubDialog = () => {
  const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '')
  })
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    if (!this.hasAttribute('open')) return

    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
  return { showModal }
}

/** The clipboard, writing or refusing; `items` turns on the ClipboardItem path (Safari's). */
export const stubClipboard = ({ refuse = false, items = false } = {}) => {
  const written: string[] = []
  const fail = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'))
  const writeText = vi.fn((text: string) => {
    if (refuse) return fail()

    written.push(text)
    return Promise.resolve()
  })
  const write = vi.fn(async (clipboardItems: { blob: Promise<Blob> }[]) => {
    if (refuse) return fail()

    written.push(await (await clipboardItems[0].blob).text())
  })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText, write: items ? write : undefined },
  })
  const ClipboardItem = items
    ? class {
        blob: Promise<Blob>
        constructor(data: Record<string, Promise<Blob>>) {
          this.blob = data['text/plain']
        }
      }
    : undefined
  vi.stubGlobal('ClipboardItem', ClipboardItem)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  return { written, writeText, write }
}

/** Keeps a click on a link from navigating happy-dom's window, as a new tab would not. */
export const blockNavigation = () => {
  const block = (event: Event) => event.preventDefault()
  window.addEventListener('click', block)
  return () => window.removeEventListener('click', block)
}
