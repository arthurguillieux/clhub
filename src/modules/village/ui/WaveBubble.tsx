"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { toast } from "@/core/ui/components/Toaster";
import { hearWaves, waveSeen, usePresence } from "@/core/presence/store";
import { waveAction } from "../actions";

const STAYS_MS = 9000;

/** « Léa te fait coucou », at the top of whatever page one is on: no sound, nothing paused, and gone by itself. */
export function WaveBubble() {
  const [wave] = usePresence().waves;
  const [held, setHeld] = useState(false);
  useEffect(() => hearWaves(), []);
  const done = useEffectEvent(() => {
    if (wave) waveSeen(wave.id);
  });
  const id = wave?.id;
  useEffect(() => {
    if (!id || held) return;
    const t = setTimeout(() => done(), STAYS_MS);
    return () => clearTimeout(t);
  }, [id, held]);

  const answer = () => {
    if (!wave) return;
    const { from, name } = wave;
    setHeld(false);
    waveSeen(wave.id);
    waveAction(from, true).then(
      (r) => toast(r === "now" || r === "later" ? `Coucou renvoyé à ${name}` : "Ce coucou n'est plus d'actualité."),
      () => toast("Le coucou n'est pas parti. Réessaie."),
    );
  };

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-[60] flex justify-center px-3 print:hidden">
      {wave && (
        <div
          key={wave.id}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-2 text-sm text-ink shadow-xl motion-safe:animate-[toast-in_180ms_ease-out]"
        >
          {wave.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- a small avatar
            <img src={wave.image} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
          ) : (
            <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-bold text-[#08080d]" style={{ background: avatarColor(wave.name) }}>
              {avatarInitial(wave.name)}
            </span>
          )}
          <p className="min-w-0 leading-tight">
            <b>{wave.name}</b> {wave.reply ? "te répond coucou" : "te fait coucou"} <span aria-hidden="true">👋</span>
          </p>
          {!wave.reply && (
            <button type="button" onClick={answer} className="min-h-11 shrink-0 rounded-full bg-primary px-3 font-bold text-primary-ink">
              Répondre coucou
            </button>
          )}
          <button type="button" onClick={() => waveSeen(wave.id)} aria-label="Fermer" className="grid h-11 w-9 shrink-0 place-items-center rounded-full text-muted hover:text-ink">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
