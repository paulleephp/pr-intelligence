import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { HelpPopupState } from '@/types/ui/components'

// Long enough to cross the 8 px gap from the button to the popup without it closing.
const HOVER_CLOSE_DELAY_MS = 150

// S7-T7: the popup opens on hover, keyboard focus, and click or tap. A click pins it open
// until another click, Escape or a click outside; otherwise it closes once the pointer and
// focus have left. The pointer may move onto the popup to read or select its text.
export function useHelpPopup(): HelpPopupState {
  const popupId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = pinned || hovered || focused

  const close = useCallback(() => {
    clearTimeout(closeTimer.current)
    setPinned(false)
    setHovered(false)
    setFocused(false)
  }, [])

  const enter = useCallback(() => {
    clearTimeout(closeTimer.current)
    setHovered(true)
  }, [])

  const leave = useCallback(() => {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setHovered(false), HOVER_CLOSE_DELAY_MS)
  }, [])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      const inside = buttonRef.current?.contains(target) || popupRef.current?.contains(target)
      if (!inside) close()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, close])

  return {
    open,
    popupId,
    buttonProps: {
      ref: buttonRef,
      // A tap fires hover and focus first, so a pointer click pins what they opened. Enter
      // or Space (detail 0) toggles what's shown, so focus alone never leaves it pinned.
      onClick: (event) => (pinned || (event.detail === 0 && open) ? close() : setPinned(true)),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
      onMouseEnter: enter,
      onMouseLeave: leave,
    },
    popupProps: {
      ref: popupRef,
      onMouseEnter: enter,
      onMouseLeave: leave,
    },
  }
}
