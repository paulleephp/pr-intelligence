/**
 * Clipboard and download for "Ask Claude" (S7-T4, app/components/_lib/clipboard.ts). Called from
 * click handlers only; the prerender test checks nothing here runs while rendering.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText, downloadText } from '@/app/components/_lib/clipboard'
import { deferred, stubClipboard } from './ask-panel-setup'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('copyText', () => {
  it('writes a string with writeText', async () => {
    const { written, write } = stubClipboard({ items: true })

    expect(await copyText('now')).toBe(true)
    expect(written).toEqual(['now'])
    expect(write).not.toHaveBeenCalled()
  })

  // Safari: the write has to start during the click, before the text has arrived.
  it('starts a ClipboardItem write before a promised text arrives', async () => {
    const { written, write } = stubClipboard({ items: true })
    const text = deferred<string>()
    const copying = copyText(text.promise)

    expect(write).toHaveBeenCalledTimes(1)
    text.resolve('later')
    expect(await copying).toBe(true)
    expect(written).toEqual(['later'])
  })

  it('waits for a promised text and uses writeText without ClipboardItem', async () => {
    const { written, writeText } = stubClipboard()

    expect(await copyText(Promise.resolve('later'))).toBe(true)
    expect(writeText).toHaveBeenCalledWith('later')
    expect(written).toEqual(['later'])
  })

  // The texts are made inside the test: a rejected promise built in the table would have no
  // handler until the test ran, and Vitest would report it as unhandled.
  it.each([
    ['refuses', () => stubClipboard({ refuse: true }), () => Promise.resolve('x')],
    ['refuses a string', () => stubClipboard({ refuse: true }), () => 'x'],
    [
      'gets a text that fails',
      () => stubClipboard({ items: true }),
      () => Promise.reject(new Error()),
    ],
  ])('returns false and logs when the clipboard %s', async (_, stub, text) => {
    stub()

    expect(await copyText(text())).toBe(false)
    expect(console.error).toHaveBeenCalledWith('Copy to the clipboard failed:', expect.anything())
  })
})

describe('downloadText', () => {
  it('clicks a link to the file, and revokes its URL a second later', async () => {
    vi.useFakeTimers()
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    downloadText('# Prompt\n\nText', 'prrev-o-r-1.md')

    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toBe('prrev-o-r-1.md')
    expect(link.href).toBe('blob:x')
    const blob = createObjectURL.mock.calls[0][0] as Blob
    expect(blob.type).toBe('text/markdown;charset=utf-8')
    expect(await blob.text()).toBe('# Prompt\n\nText')

    vi.advanceTimersByTime(999)
    expect(revoke).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(revoke).toHaveBeenCalledWith('blob:x')
  })
})
