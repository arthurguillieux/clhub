"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BAG, SWORD_CARRIED } from "../domain/bag";

type Portraits = typeof import("../engine/portraits");

/** The bag: the album in its own pocket, then what I carry; what is touched says what it is for. */
export function InventoryBody({ souvenirs, sword, portraits, onAlbum, viewpoint }: { souvenirs: number; sword: boolean; portraits: Portraits | null; onAlbum: () => void; viewpoint: () => string | null }) {
  const bag = sword ? [SWORD_CARRIED, ...BAG] : BAG;
  const router = useRouter();
  const [held, setHeld] = useState(bag[0]!.k);
  const thing = bag.find((c) => c.k === held)!;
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
        {bag.map((c) => (
          <li key={c.k}>
            <button type="button" aria-label={c.n} aria-pressed={c.k === held} onClick={() => setHeld(c.k)}>
              {picture(c.k)}
            </button>
          </li>
        ))}
        {Array.from({ length: 8 - bag.length }, (_, i) => (
          <li key={i} aria-hidden="true" />
        ))}
      </ul>
      <p className="vg-held" aria-live="polite">
        <b>{thing.n}</b>
        {thing.text}
      </p>
      {/* A roof that flickers, a wall one sees through: where I am and which way I look go with it. */}
      <button
        type="button"
        onClick={() => router.push(`/signaler?page=${encodeURIComponent(`/village?vue=${viewpoint() ?? ""}`)}`)}
        className="mt-3 min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        Signaler un défaut ici
      </button>
    </div>
  );
}
