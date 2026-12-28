// D33 (user, 2026-12-28): "Ask Claude" and the Desktop link open a
// confirmation first. Only the dialog's own button copies the prompt and opens
// Claude; that click is the user gesture the clipboard and the new tab need.
const dialog = document.querySelector('dialog.ask-dialog')
const confirmLink = dialog.querySelector('.cta')
const confirmLabel = confirmLink.querySelector('span')
const newTabIcon = confirmLink.querySelector('img')
const LABELS = { web: 'Open Claude', desktop: 'Open Claude Desktop' }

document.querySelectorAll('[data-ask]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const target = trigger.dataset.ask
    confirmLabel.textContent = LABELS[target]
    // Desktop opens the app (claude://), not a new tab: no target, no icon.
    const desktop = target === 'desktop'
    newTabIcon.hidden = desktop
    if (desktop) {
      confirmLink.removeAttribute('target')
      confirmLink.removeAttribute('rel')
    } else {
      confirmLink.target = '_blank'
      confirmLink.rel = 'noopener'
    }
    dialog.showModal()
  })
})

confirmLink.addEventListener('click', () => {
  dialog.close('confirm')
})

// A click outside the box lands on the dialog element itself: cancel.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close('cancel')
})
