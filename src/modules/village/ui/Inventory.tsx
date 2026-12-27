"use client";

import { useState } from "react";
import { BAG } from "../domain/bag";

type Portraits = typeof import("../engine/portraits");

/** The bag: the album in its own pocket, then what I carry; what is touched says what it is for. */
export function InventoryBody({ souvenirs, portraits, onAlbum }: { souvenirs: number; portraits: Portraits | null; onAlbum: () => void }) {
  const [held, setHeld] = useState(BAG[0]!.k);
  const thing = BAG.find((c) => c.k === held)!;
  // eslint-disable-next-line @next/next/no-img-element -- drawn here
  const picture = (k: string) => (portraits ? <img src={portraits.bagThumb(k)} alt="" /> : <span aria-hidden="true" />);
  return (
    <div className="overflow-y-auto px-5 pb-6">
      <button type="button" onClick={onAlbum} className="vg-pocket">
        {picture("album")}
        <span>
          <b>Ton album de souvenirs</b>
          <small>{souvenirs === 0 ? "Il attend sa première image. Va te promener…" : souvenirs === 1 ? "Un souvenir dedans" : `${souvenirs} souvenirs dedans`}</small>
        </span>
      </button>
      <ul className="vg-slots" aria-label="Ce que tu as sur toi">
        {BAG.map((c) => (
          <li key={c.k}>
            <button type="button" aria-label={c.n} aria-pressed={c.k === held} onClick={() => setHeld(c.k)}>
              {picture(c.k)}
            </button>
          </li>
        ))}
        {Array.from({ length: 8 - BAG.length }, (_, i) => (
          <li key={i} aria-hidden="true" />
        ))}
      </ul>
      <p className="vg-held" aria-live="polite">
        <b>{thing.n}</b>
        {thing.text}
      </p>
    </div>
  );
}
