// Hold a square to undo it (iOS long-press, 0.5s), or right-click it on a
// computer. Spread the returned props on the element that wraps the <Board>.
// A hold that fires swallows the click that follows, so the square's sheet
// doesn't open on release. Moving a finger more than 10px cancels (scrolling).

import { useRef } from 'react'

/**
 * @param {object} o
 * @param {(i:number)=>boolean} o.isMarked  is cell i dabbed right now
 * @param {(i:number)=>void} o.onUndo       take cell i off the board
 * @param {boolean} [o.enabled]
 */
export function useHoldToUndo({ isMarked, onUndo, enabled = true }) {
  const latest = useRef({ isMarked, onUndo })
  latest.current = { isMarked, onUndo }
  const press = useRef({ timer: null, fired: false, x: 0, y: 0 })
  if (!enabled) return {}

  const tileIndex = (target) => {
    const el = target.closest?.('.tile')
    return el?.parentElement ? [...el.parentElement.children].indexOf(el) : -1
  }
  const cancel = () => clearTimeout(press.current.timer)
  return {
    onPointerDown: (e) => {
      const i = tileIndex(e.target)
      if (i < 0) return
      press.current.fired = false
      press.current.x = e.clientX; press.current.y = e.clientY
      clearTimeout(press.current.timer)
      press.current.timer = setTimeout(() => {
        if (latest.current.isMarked(i)) { press.current.fired = true; latest.current.onUndo(i) }
      }, 500)
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onPointerMove: (e) => {
      if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) cancel()
    },
    onClickCapture: (e) => {
      if (press.current.fired) { e.stopPropagation(); e.preventDefault(); press.current.fired = false }
    },
    onContextMenu: (e) => {
      const i = tileIndex(e.target)
      if (i < 0) return
      e.preventDefault()
      if (!press.current.fired) latest.current.onUndo(i)
    },
  }
}
