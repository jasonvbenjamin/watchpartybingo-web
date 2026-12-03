// The on-air tag: a red pill with a broadcast glyph (iOS BroadcastParts OnAirTag).
export default function OnAirTag({ text = 'LIVE', className = '' }) {
  return (
    <span className={`on-air ${className}`} aria-hidden="true">
      <svg viewBox="0 0 16 12" width="13" height="10" className="on-air__glyph">
        <circle cx="8" cy="6" r="1.8" fill="currentColor" />
        <path d="M5 3a4.2 4.2 0 0 0 0 6M11 3a4.2 4.2 0 0 1 0 6M2.6 1a7.4 7.4 0 0 0 0 10M13.4 1a7.4 7.4 0 0 1 0 10"
          stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
      {text}
    </span>
  )
}
