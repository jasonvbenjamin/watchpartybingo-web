// A TV on a low stand, glowing into the room (iOS BroadcastParts TVSet).
// Its screen holds whatever you put in it.
export default function TVSet({ children, className = '' }) {
  return (
    <div className={`tv ${className}`}>
      <div className="tv__bezel">
        <div className="tv__screen">{children}</div>
      </div>
      <div className="tv__stand" aria-hidden="true"><span /><span /></div>
    </div>
  )
}
