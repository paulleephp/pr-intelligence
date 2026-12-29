// Clipboard and download for "Ask Claude" (S7-T4). Browser-only: called from event handlers, never
// while rendering, so the prerendered page touches no browser global.

const TEXT_TYPE = 'text/plain'
const JSON_TYPE = 'application/json'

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

/** Saves the text as a JSON file, through a temporary link. */
export const downloadText = (text: string, fileName: string): void => {
  const blob = new Blob([text], { type: JSON_TYPE })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
