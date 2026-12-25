"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { setShowPresenceAction } from "./actions";
import type { Here } from "./registry";
import { beatNow, setPresence, usePresence } from "./store";

const open = () => {
  setPresence({ open: true });
  void beatNow();
};

const Dot = () => <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2fd27a] shadow-[0_0_8px_#2fd27a]" />;

function Face({ who, size = 40 }: { who: Here; size?: number }) {
  const box = { width: size, height: size };
  return who.image ? (
    // eslint-disable-next-line @next/next/no-img-element -- a small avatar
    <img src={who.image} alt="" className="shrink-0 rounded-full object-cover" style={box} />
  ) : (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full text-sm font-bold text-[#08080d]" style={{ ...box, background: avatarColor(who.name) }}>
      {avatarInitial(who.name)}
    </span>
  );
}

/** In the header: a green dot and how many others are here. Nothing when nobody else is. */
export function PresenceChip() {
  const n = usePresence().others?.length ?? 0;
  if (!n) return null;
  const label = `${n} autre${n > 1 ? "s" : ""} membre${n > 1 ? "s" : ""} en ligne : voir où`;
  return (
    <button type="button" onClick={open} aria-label={label} title={label} className="-mx-2 -my-2 flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold text-ink hover:bg-surface-raised">
      <Dot />
      {n}
    </button>
  );
}

/** On the home page: who is here with us, and the way to see what they're up to. */
export function PresenceCard() {
  const { others } = usePresence();
  const n = others?.length ?? 0;
  const title = others === null ? "Qui est là ?" : n === 0 ? "Le club est calme, tu gardes la maison ☕" : n === 1 ? `${others[0]!.name} est là en même temps que toi` : `${n} membres sont là en même temps que toi`;
  return (
    <button type="button" onClick={open} className="mt-4 flex min-h-16 w-full items-center gap-3 rounded-card border border-line bg-surface px-4 py-3 text-left hover:border-primary/40">
      {n > 0 ? (
        <span className="flex shrink-0 -space-x-2.5">
          {others!.slice(0, 3).map((h) => (
            <span key={h.id} className="rounded-full ring-2 ring-surface">
              <Face who={h} size={34} />
            </span>
          ))}
        </span>
      ) : (
        <span aria-hidden="true" className="text-xl">👋</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          {n > 0 && <Dot />}
          <span className="min-w-0">{title}</span>
        </span>
        <span className="block text-xs text-muted">{n > 0 ? "Va voir ce qui se passe, et rejoins le mouvement" : "Dès que quelqu'un passe, tu le verras ici"}</span>
      </span>
      <span aria-hidden="true" className="text-muted">›</span>
    </button>
  );
}

/** The window: each one, and the place they're in (one tap to go there too); below, whether we're shown ourselves. */
export function PresenceWindow() {
  const { others, shown, open: isOpen } = usePresence();
  const box = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const close = () => setPresence({ open: false });

  useEffect(() => {
    const d = box.current;
    if (!d) return;
    if (isOpen && !d.open) d.showModal();
    if (!isOpen && d.open) d.close();
  }, [isOpen]);

  const show = async (on: boolean) => {
    setSaving(true);
    setPresence({ shown: on });
    try {
      await setShowPresenceAction(on);
    } finally {
      await beatNow();
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={box}
      aria-label="Qui est là ?"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60"
    >
      {isOpen && (
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold">Qui est là ?</h2>
          <button type="button" onClick={close} aria-label="Fermer" className="-m-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">✕</button>
        </div>
        {others?.length ? (
          <ul className="mt-3 flex max-h-[50vh] flex-col gap-1 overflow-y-auto">
            {others.map((h) => (
              <li key={h.id} className="flex min-h-14 items-center gap-3">
                <Link href={`/membres/${h.id}`} onClick={close} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 hover:bg-surface-raised">
                  <Face who={h} />
                  <span className="min-w-0">
                    <b className="block truncate text-sm">{h.name}</b>
                    <span className="block truncate text-xs text-muted">
                      {h.place.emoji} {h.place.label}
                    </span>
                  </span>
                </Link>
                {h.place.href && (
                  <Link href={h.place.href} onClick={close} aria-label={`Y aller aussi : ${h.name} est ${h.place.label}`} className="grid min-h-10 shrink-0 place-items-center rounded-full border border-line px-3.5 text-xs font-semibold hover:border-primary/60">
                    Y aller aussi
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Personne d&apos;autre pour l&apos;instant. Dès que quelqu&apos;un passe, tu le verras ici.</p>
        )}
        <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 border-t border-line-soft pt-4">
          <input type="checkbox" checked={shown} disabled={saving} onChange={(e) => void show(e.target.checked)} className="mt-0.5 h-5 w-5 accent-primary" />
          <span>
            <span className="block text-sm font-semibold">Me montrer aux autres quand je suis là</span>
            <span className="block text-xs text-muted">On voit la section où tu es, jamais la page. Ce qui est secret le reste, et rien n&apos;est gardé.</span>
          </span>
        </label>
      </div>
      )}
    </dialog>
  );
}
