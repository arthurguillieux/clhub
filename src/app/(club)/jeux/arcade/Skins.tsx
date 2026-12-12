"use client";

import { useState } from "react";
import { SKINS, SKIN_COOKIE, type SkinId } from "@/modules/arcade/domain/skins";

/** Kept in a cookie so the server draws the arcade in the right look from the start. */
function wear(id: SkinId) {
  document.cookie = `${SKIN_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
  document.querySelector("[data-arcade-room]")?.setAttribute("data-skin", id);
}

/** The looks, once unlocked; until then, how far there is to go. */
export function Skins({ unlocked, current, played, total }: { unlocked: boolean; current: SkinId; played: number; total: number }) {
  const [skin, setSkin] = useState(current);
  if (!unlocked)
    return (
      <p className="px-2 text-center text-base leading-tight text-[#8a8aa8]">
        🔒 Habillages : un score sur chaque jeu (sauf le Cube) pour les débloquer ({played}/{total})
      </p>
    );
  return (
    <div role="group" aria-label="Habillage de la borne" className="flex flex-wrap items-center justify-center gap-1.5">
      {SKINS.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-pressed={skin === s.id}
          onClick={() => {
            wear(s.id);
            setSkin(s.id);
          }}
          className={`min-h-9 rounded-lg border-2 px-2.5 text-base uppercase leading-none ${skin === s.id ? "border-[#ffcc29] text-[#ffcc29]" : "border-[#2d2d52] text-[#bdbdd6]"}`}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
