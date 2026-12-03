// Confetti on your bingo.
export default function Celebration() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 40 }).map((_, i) => (
        <span key={i} style={{
          left: `${(i * 2.5) % 100}%`,
          background: i % 2 ? 'var(--accent)' : 'var(--accent-2)',
          animationDelay: `${(i % 10) * 0.07}s`,
        }} />
      ))}
    </div>
  )
}
