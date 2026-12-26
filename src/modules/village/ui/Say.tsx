"use client";

import { useEffect, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";

type Voices = Record<string, string>;
const MAX = 80;
const URL = "/api/village/paroles";

/** What everyone says in the village, asked for every few seconds while `on`; and my own line. */
export function useVoices(on: boolean): [Voices, (text: string) => Promise<boolean>] {
  const [voices, setVoices] = useState<Voices>({});
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    let over = false;
    const look = async () => {
      if (!document.hidden)
        try {
          const res = await fetch(URL, { cache: "no-store", signal: AbortSignal.timeout(5000) });
          const fresh = res.ok ? ((await res.json()) as Voices) : null;
          // The same words again: nothing to draw.
          if (fresh && !over) setVoices((was) => (JSON.stringify(was) === JSON.stringify(fresh) ? was : fresh));
        } catch {} // without the network, what was said stays there
      if (!over) timer = setTimeout(look, 4000);
    };
    void look();
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [on]);
  const speak = async (text: string) => {
    try {
      const res = await fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      if (!res.ok) throw new Error(String(res.status));
      setVoices((await res.json()) as Voices);
      return true;
    } catch {
      toast("Ta phrase n'est pas partie. Réessaie.");
      return false;
    }
  };
  return [voices, speak];
}

/** One line, over my head. */
export function SayBody({ current, onSay, onDone }: { current: string | null; onSay: (text: string) => Promise<boolean>; onDone: () => void }) {
  const [text, setText] = useState(current ?? "");
  const [pending, setPending] = useState(false);
  const send = async (line: string) => {
    setPending(true);
    const sent = await onSay(line);
    setPending(false);
    if (sent) onDone();
  };
  return (
    <form
      className="px-5 pb-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() && !pending) void send(text);
      }}
    >
      <label htmlFor="vg-say" className="block text-sm text-muted">
        Ta phrase s&apos;affiche cinq minutes au-dessus de ta tête, pour ceux qui sont au village.
      </label>
      <textarea
        id="vg-say"
        autoFocus
        rows={2}
        maxLength={MAX}
        value={text}
        onChange={(e) => setText(e.target.value.replace(/\n/g, " "))}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }}
        placeholder="Qui joue ce soir ?"
        className="mt-3 w-full resize-none rounded-2xl border border-line bg-surface-raised p-3 text-base"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || !text.trim()}>
          Afficher la bulle
        </Button>
        {current && (
          <Button variant="ghost" disabled={pending} onClick={() => void send("")}>
            Effacer la bulle
          </Button>
        )}
      </div>
    </form>
  );
}
