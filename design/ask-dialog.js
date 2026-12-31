// D33 (user, 2026-12-28): "Ask Claude" opens a confirmation first. Only the
// dialog's own "Open Claude" link copies the prompt and opens claude.ai in a
// new tab; that click is the user gesture the clipboard and the new tab need.
const dialog = document.querySelector('dialog.ask-dialog')
const confirmLink = dialog.querySelector('.cta')

document.querySelector('[data-ask]').addEventListener('click', () => {
  dialog.showModal()
})

confirmLink.addEventListener('click', () => {
  dialog.close('confirm')
})

// A click outside the box lands on the dialog element itself: cancel.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close('cancel')
})
