import { SOUVENIRS, souvenir } from "../domain/souvenirs";

type Portraits = typeof import("../engine/portraits");
const dayOf = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/** What one came across, in the order it was found; then the empty places, with a word on where to look. */
export function AlbumBody({ found, portraits }: { found: { k: string; day: string }[]; portraits: Portraits | null }) {
  const have = found.flatMap(({ k, day }) => {
    const s = souvenir(k);
    return s ? [{ ...s, day }] : [];
  });
  const left = SOUVENIRS.filter((s) => !found.some((f) => f.k === s.k));
  return (
    <div className="overflow-y-auto px-5 pb-6">
      <ul className="vg-album">
        {have.map((s) => (
          <li key={s.k}>
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
            {portraits ? <img src={portraits.keepThumb(s.k)} alt="" /> : <span />}
            <b>{s.n}</b>
            <p>{s.text}</p>
            <small>{dayOf(s.day)}</small>
          </li>
        ))}
        {left.map((s) => (
          <li key={s.k} className="vg-missing">
            <p>{s.hint}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Just found: its picture, which goes into the album by itself. */
export function FoundCard({ k, portraits, onOpen }: { k: string; portraits: Portraits | null; onOpen: () => void }) {
  const s = souvenir(k);
  if (!s) return null;
  return (
    <button type="button" onClick={onOpen} className="vg-found">
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
      {portraits && <img src={portraits.keepThumb(k)} alt="" />}
      <span>
        <b>{s.n}</b>
        <span>{s.text}</span>
        <small>Dans ton album de souvenirs ›</small>
      </span>
    </button>
  );
}
