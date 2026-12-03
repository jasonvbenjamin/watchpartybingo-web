// Tonight's snaps, kept on this device. Tap one to save or share it.
import { dataUrlToBlob, shareOrDownload } from '../../lib/shareCard'

export default function SnapAlbum({ snaps, compact = false }) {
  const save = async (s, i) => {
    try {
      const blob = await dataUrlToBlob(s.url)
      await shareOrDownload(blob, `watch-party-bingo-snap-${i + 1}.jpg`, { title: s.trope || 'My snap' })
    } catch { /* nothing to save */ }
  }
  return (
    <section className={`snapbook${compact ? ' snapbook--compact' : ''}`} aria-label="Your snaps">
      <h3 className="snapbook__head">📸 Your snaps ({snaps.length})</h3>
      <div className="snapbook__grid">
        {snaps.map((s, i) => (
          <button type="button" key={s.id} className="snapbook__item" onClick={() => save(s, i)}
            aria-label={`Save snap${s.trope ? ` of ${s.trope}` : ''}`}>
            <img src={s.url} alt="" />
            {s.trope && <span>{s.trope}</span>}
          </button>
        ))}
      </div>
      <p className="dim tiny snapbook__hint">Snaps stay on this device. Tap one to save it.</p>
    </section>
  )
}
