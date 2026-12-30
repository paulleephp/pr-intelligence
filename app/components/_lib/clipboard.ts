// Clipboard and download for "Ask Claude" (S7-T4). Browser-only: called from event handlers, never
// while rendering, so the prerendered page touches no browser global.

const TEXT_TYPE = 'text/plain'
// With the charset, a browser that shows the file in place (iOS Safari) reads it as UTF-8.
const MARKDOWN_TYPE = 'text/markdown;charset=utf-8'

// Long enough for the browser to start the download before its URL is revoked.
const REVOKE_DELAY_MS = 1000

const toBlob = async (text: Promise<string>): Promise<Blob> =>
  new Blob([await text], { type: TEXT_TYPE })

// Safari only lets a page write to the clipboard during the click itself. A ClipboardItem with a
// promise starts the write there and fills it in when the text arrives; elsewhere, write it then.
const writeLater = async (text: Promise<string>): Promise<void> => {
  const canWriteItems = typeof ClipboardItem !== 'undefined' && navigator.clipboard.write
  if (!canWriteItems) {
    await navigator.clipboard.writeText(await text)
    return
  }

  const item = new ClipboardItem({ [TEXT_TYPE]: toBlob(text) })
  await navigator.clipboard.write([item])
}

/** Copies the text, now or once it arrives; false if the browser refused. */
export const copyText = async (text: string | Promise<string>): Promise<boolean> => {
  try {
    if (typeof text === 'string') await navigator.clipboard.writeText(text)
    else await writeLater(text)
    return true
  } catch (err) {
    console.error('Copy to the clipboard failed:', err)
    return false
  }
}

/** Saves the text as a Markdown file, through a temporary link. */
export const downloadText = (text: string, fileName: string): void => {
  const blob = new Blob([text], { type: MARKDOWN_TYPE })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Safari and Firefox can cancel the download if the URL goes during the click.
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}
