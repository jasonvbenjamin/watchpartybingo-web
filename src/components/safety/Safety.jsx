// Report + Block surfaces, ported from iOS Features/Shared/SafetyViews.swift:
// the menu on player rows and snaps (never on yourself), the block
// confirmation, the "send your report by email" note, and the full-size snap
// viewer with its own menu.
//
// One <SafetyProvider> per game screen holds every prompt, so a row only needs
//   <SafetyButton userId={p.user_id} name={p.name} />
// and a name only needs
//   const { displayName } = useSafety(); displayName(p.user_id, p.name)
//
// iOS opens the menu on a long-press. The web shows a visible "⋯" button
// instead (and right-click opens the same menu), so it's findable with a mouse,
// a keyboard or a screen reader.

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { Sheet, Modal } from '../Sheet'
import { blockList, useBlockList, BLOCKED_PLACEHOLDER, ReportComposer } from '../../lib/safety'
import { buzz } from '../../lib/game'
import '../../styles/safety.css'

const SafetyContext = createContext(null)

const lower = (s) => String(s || '').toLowerCase()

/**
 * @param {string} uid        your player id (menus never show on yourself)
 * @param {string} code       the game code, for reports
 * @param {string} selfName   your name, for reports
 * @param {Array}  people     player_states / winners rows: the real name for reports
 */
export function SafetyProvider({ uid, code = '', selfName = '', people = [], children }) {
  const blocked = useBlockList()
  const [menu, setMenu] = useState(null)        // subject on the action sheet
  const [pendingBlock, setPendingBlock] = useState(null)
  const [reportNote, setReportNote] = useState(false)
  const [snap, setSnap] = useState(null)        // snap in the full-size viewer
  const [copied, setCopied] = useState(false)

  const isSelf = useCallback((id) => !!id && lower(id) === lower(uid), [uid])
  const isBlocked = useCallback((id) => !isSelf(id) && blocked.some((e) => e.id === lower(id)), [blocked, isSelf])
  const displayName = useCallback((id, name) => (isBlocked(id) ? BLOCKED_PLACEHOLDER : name), [isBlocked])
  /** The player's real per-game name (for report emails), even when blocked. */
  const reportName = useCallback((id) => people.find((p) => lower(p.user_id) === lower(id))?.name || null, [people])

  const openMenu = useCallback((subject) => {
    if (!subject?.userId || isSelf(subject.userId)) return
    setMenu({ ...subject, name: reportName(subject.userId) || subject.name || 'Player' })
  }, [isSelf, reportName])

  const openSnap = useCallback((s) => setSnap(s), [])

  function sendReport(subject) {
    const url = ReportComposer.mailURL({
      gameCode: code, reporterName: selfName,
      playerName: subject.name, playerId: subject.userId,
      snapId: subject.snap?.id ?? null, snapPath: subject.snap?.path ?? null,
    })
    window.location.href = url
    // The browser can't tell us whether Mail opened, so always leave the way out.
    setCopied(false)
    setReportNote(true)
  }

  function confirmBlock() {
    const s = pendingBlock
    if (!s) return
    buzz([0, 30, 40, 30])
    blockList.block(s.userId, s.name)
    setPendingBlock(null)
    // Blocking from the viewer closes it: their photo is gone now.
    if (snap && lower(snap.user_id) === lower(s.userId)) setSnap(null)
  }

  const value = useMemo(() => ({ uid, isSelf, isBlocked, displayName, openMenu, openSnap }),
    [uid, isSelf, isBlocked, displayName, openMenu, openSnap])

  return (
    <SafetyContext.Provider value={value}>
      {children}

      {snap && <SnapViewer snap={snap} onClose={() => setSnap(null)} />}

      {menu && (
        <Sheet onClose={() => setMenu(null)} className="safety-sheet" title={undefined}>
          <div className="safety-sheet__who">{menu.snap ? 'This photo' : displayName(menu.userId, menu.name)}</div>
          <button className="safety-action" onClick={() => { const s = menu; setMenu(null); sendReport(s) }}>
            <FlagIcon /> {menu.snap ? 'Report photo' : isBlocked(menu.userId) ? 'Report player' : `Report ${menu.name}`}
          </button>
          {isBlocked(menu.userId) ? (
            <button className="safety-action" onClick={() => { buzz(10); blockList.unblock(menu.userId); setMenu(null) }}>
              <HandIcon /> Unblock player
            </button>
          ) : (
            <button className="safety-action safety-action--danger" onClick={() => { setPendingBlock(menu); setMenu(null) }}>
              <HandIcon /> Block {menu.name}
            </button>
          )}
          <button className="safety-action safety-action--cancel" onClick={() => setMenu(null)}>Cancel</button>
        </Sheet>
      )}

      {pendingBlock && (
        <Modal onClose={() => setPendingBlock(null)} label={`Block ${pendingBlock.name}?`} className="safety-dialog">
          <h2 className="safety-dialog__title">Block {pendingBlock.name}?</h2>
          <p className="safety-dialog__body">You won&apos;t see their photos or name in your games.</p>
          <button className="btn2 btn2--destructive btn2--block" onClick={confirmBlock}>Block</button>
          <button className="btn2 btn2--secondary btn2--block safety-dialog__cancel" onClick={() => setPendingBlock(null)}>Cancel</button>
        </Modal>
      )}

      {reportNote && (
        <Modal onClose={() => setReportNote(false)} label="Send your report by email" className="safety-dialog">
          <h2 className="safety-dialog__title">Send your report by email</h2>
          <p className="safety-dialog__body">
            If Mail didn&apos;t open, email {ReportComposer.address} with the game code {code || 'you played'} and what happened.
          </p>
          <button className="btn2 btn2--secondary btn2--block" onClick={async () => {
            try { await navigator.clipboard.writeText(ReportComposer.address); setCopied(true) } catch { /* no clipboard */ }
          }}>{copied ? 'Copied' : 'Copy address'}</button>
          <button className="btn2 btn2--block safety-dialog__cancel" onClick={() => setReportNote(false)}>OK</button>
        </Modal>
      )}
    </SafetyContext.Provider>
  )
}

/** Safety helpers for the current game. Outside a provider: nothing is blocked, menus are off. */
export function useSafety() {
  const ctx = useContext(SafetyContext)
  const blocked = useBlockList()
  return ctx || {
    uid: null,
    isSelf: () => false,
    isBlocked: (id) => blocked.some((e) => e.id === lower(id)),
    displayName: (id, name) => (blocked.some((e) => e.id === lower(id)) ? BLOCKED_PLACEHOLDER : name),
    openMenu: () => {},
    openSnap: () => {},
  }
}

/** The "⋯" on another player's row. Renders nothing for yourself. */
export function SafetyButton({ userId, name, snap, className = '' }) {
  const { isSelf, openMenu, displayName } = useSafety()
  if (!userId || isSelf(userId)) return null
  const shown = displayName(userId, name)
  return (
    <button type="button" className={`safety-more ${className}`}
      aria-label={snap ? 'Photo options' : `Options for ${shown}`}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); openMenu({ userId, name, snap }) }}
      onKeyDown={(e) => e.stopPropagation()}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="5" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2" fill="currentColor" />
        <circle cx="19" cy="12" r="2" fill="currentColor" />
      </svg>
    </button>
  )
}

/** Right-click on a row opens the same menu (the desktop long-press). Spread onto the row. */
export function useSafetyContextMenu() {
  const { isSelf, openMenu } = useSafety()
  return (userId, name, snap) => (isSelf(userId) || !userId ? {} : {
    onContextMenu: (e) => { e.preventDefault(); openMenu({ userId, name, snap }) },
  })
}

/** One snap, full screen, with a visible "⋯" for Report / Block (iOS SnapViewer). */
export function SnapViewer({ snap, onClose }) {
  const { isSelf, displayName, openMenu } = useSafety()
  const own = isSelf(snap.user_id)
  return (
    <Modal onClose={onClose} label={`Snap of ${snap.trope_text || 'the night'}`} className="snap-viewer">
      {snap.url ? <img className="snap-viewer__img" src={snap.url} alt={`Snap of ${snap.trope_text || 'the night'}`} />
        : <div className="snap-viewer__img snap-viewer__img--empty" aria-hidden="true">📷</div>}
      {!own && (
        <button type="button" className="snap-viewer__more" aria-label="More options"
          onClick={() => openMenu({ userId: snap.user_id, name: snap.name, snap })}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="5" cy="12" r="2.2" fill="currentColor" /><circle cx="12" cy="12" r="2.2" fill="currentColor" />
            <circle cx="19" cy="12" r="2.2" fill="currentColor" />
          </svg>
        </button>
      )}
      <div className="snap-viewer__cap">
        {snap.trope_text && <b>{snap.trope_text}</b>}
        <span>{own ? 'You' : displayName(snap.user_id, snap.name || 'Someone')}</span>
      </div>
    </Modal>
  )
}

/** "By joining you agree to our Terms." under Join (iOS TermsNote). */
export function TermsNote({ verb = 'joining' }) {
  return (
    <p className="terms-note">
      By {verb} you agree to our <a href={`${import.meta.env.BASE_URL}terms/`}>Terms</a>.
    </p>
  )
}

export function FlagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 21V4m0 0h11l-2 4 2 4H5" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </svg>
  )
}
export function HandIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-7.5v-1a1.5 1.5 0 0 1 3 0V12m0-6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6.5 7S5 18.5 4 16l-1.6-3.6a1.4 1.4 0 0 1 2.4-1.4L8 14"
        stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}
