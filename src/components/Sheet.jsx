// Bottom sheet and centred modal. Both close on scrim tap and Escape.
//
//   <Sheet onClose={…} title="Leaderboard">…</Sheet>
//   <Modal onClose={…}>…</Modal>

import { useEffect } from 'react'

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

export function Sheet({ onClose, title, className = '', children, closeLabel = 'Close' }) {
  useEscape(onClose)
  return (
    <div className="sheet-scrim" onClick={onClose}>
      <div className={`sheet sheet-dark ${className}`} role="dialog" aria-modal="true" aria-label={title}
        onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label={closeLabel}>✕</button>
        {title && <h2>{title}</h2>}
        {children}
      </div>
    </div>
  )
}

export function Modal({ onClose, className = '', label, children }) {
  useEscape(onClose)
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className={`modal-card ${className}`} role="dialog" aria-modal="true" aria-label={label}
        onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">✕</button>
        {children}
      </div>
    </div>
  )
}
