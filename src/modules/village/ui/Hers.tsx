"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { pictureOf } from "../domain/pictures";
import type { loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

/** In the corridor of the wing of Sekhmet: a picture and what it tells; or its veil. */
export function PictureBody({ id }: { id: string }) {
  const p = pictureOf(id);
  if (!p) return null;
  return (
    <div className="min-h-0 overflow-y-auto px-5 pt-14 pb-7 md:px-8">
      <span className="vg-work mx-auto block w-fit">
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the village, already at its size */}
        {p.src ? <img src={p.src} alt="" className="block h-auto w-full" /> : <span role="img" aria-label="Un voile de velours violet" className="vg-veil" />}
      </span>
      <div className="vg-cartel mx-auto mt-6">
        <h2 className="font-display text-xl font-extrabold">{p.name}</h2>
        <p>{p.when}</p>
      </div>
      <p className="mx-auto mt-4 max-w-[44ch] text-base leading-relaxed">{p.text}</p>
    </div>
  );
}

/** Her grimoire: what a woman of the club writes there goes into the fire, and nowhere else. It never leaves this page. */
export function GrimoireBody({ may, engine, onClose }: { may: boolean; engine: React.RefObject<Engine | null>; onClose: () => void }) {
  const [text, setText] = useState("");
  if (!may)
    return (
      <div className="vg-grimoire">
        <h2>Le grimoire</h2>
        <p>Seules les femmes du club peuvent y écrire. Tu peux regarder le feu, il est à tout le monde.</p>
      </div>
    );
  return (
    <form
      data-keep=""
      className="vg-grimoire"
      onSubmit={(e) => {
        e.preventDefault();
        const said = text.trim();
        if (!said) return;
        // Watched from in front of the cauldron: the book closes first.
        onClose();
        void engine.current?.burn(said).then(() => toast("C'est parti en fumée."));
      }}
    >
      <h2>Le grimoire</h2>
      <label htmlFor="vg-grimoire">Écris ce que tu veux laisser au feu : une colère, une peur, un nom.</label>
      <textarea id="vg-grimoire" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={6} autoComplete="off" spellCheck={false} />
      <p>Personne ne le lira : ta page n&apos;est envoyée nulle part, elle brûle ici.</p>
      <Button type="submit" disabled={!text.trim()}>
        Jeter au feu
      </Button>
    </form>
  );
}
