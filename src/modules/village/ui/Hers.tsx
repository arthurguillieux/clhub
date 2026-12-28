"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import type { loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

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
