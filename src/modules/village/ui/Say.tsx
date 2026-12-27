"use client";

import { useEffect, useState, type ReactNode } from "react";
import { onTold } from "@/core/presence/link";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import type { Voice } from "../data/voices";
import { ChatLog } from "./ChatLog";
import { keptFace, newFace } from "./myFace";

export type Voices = Record<string, Voice>;
const MAX = 80;
const URL = "/api/village/paroles";

/** Sends one line; `to`: this member alone, and `portrait`, my villager, to say it on their screen (its head when it is for all). What is heard afterwards, or null when it didn't leave. */
export async function say(text: string, to: { id: string; name: string } | null = null, portrait: string | null = null): Promise<Voices | null> {
  try {
    const res = await fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, ...(to && { to: to.id }), ...(portrait && { portrait }) }) });
    if (!res.ok) throw new Error(String(res.status));
    const { voices, sent } = (await res.json()) as { voices: Voices; sent: "now" | "later" | "no" };
    if (to) toast(sent === "now" ? `Message envoyé à ${to.name}` : sent === "later" ? `${to.name} vient de partir : ton message l'attend dans sa cloche` : `${to.name} ne peut pas encore recevoir de message.`);
    return sent === "no" ? null : voices;
  } catch {
    toast("Ta phrase n'est pas partie. Réessaie.");
    return null;
  }
}

/** To the whole village: it leaves at once, and my head follows if it had to be drawn. */
export async function sayToAll(me: string, text: string): Promise<Voices | null> {
  const heard = await say(text, null, text ? keptFace(me) : null);
  if (heard && text)
    void newFace(me)
      .then((portrait) => (portrait ? fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ portrait }) }) : null))
      .catch(() => {}); // my photo, or my initial
  return heard;
}

/** What is said to me in the village: told at once by the club, asked for on arrival and whenever its line was cut. `tv`: a whole room is reading, so only what is meant for all, asked for now and then. */
export function useVoices(on: boolean, me = "", tv = false): [Voices, (text: string, to?: { id: string; name: string } | null, portrait?: string | null) => Promise<boolean>] {
  const [voices, setVoices] = useState<Voices>({});
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    let over = false;
    // The same words again: nothing to draw.
    const hear = (fresh: Voices) => !over && setVoices((was) => (JSON.stringify(was) === JSON.stringify(fresh) ? was : fresh));
    const look = async () => {
      if (!document.hidden)
        try {
          const res = await fetch(tv ? `${URL}?tous` : URL, { cache: "no-store", signal: AbortSignal.timeout(5000) });
          if (res.ok) hear((await res.json()) as Voices);
        } catch {} // without the network, what was said stays there
      // A line said five minutes ago goes by itself, even when nothing more is said.
      if (!over) timer = setTimeout(look, tv ? 4000 : 30_000);
    };
    const again = () => {
      clearTimeout(timer);
      void look();
    };
    again();
    const stops = tv ? [] : [onTold<Voices>("voices", hear), onTold("hello", again)];
    return () => {
      over = true;
      clearTimeout(timer);
      stops.forEach((stop) => stop());
    };
  }, [on, tv]);
  const speak = async (text: string, to: { id: string; name: string } | null = null, portrait: string | null = null) => {
    const heard = to ? await say(text, to, portrait) : await sayToAll(me, text);
    if (heard) setVoices(heard);
    return !!heard;
  };
  return [voices, speak];
}

const CHOICE = "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line py-1 text-sm has-checked:border-transparent has-checked:bg-primary has-checked:font-bold has-checked:text-primary-ink has-focus-visible:ring-2 has-focus-visible:ring-primary";

/** One line over my head: for everyone in the village, or for one of those who are online. */
export function SayBody({
  me,
  current,
  to,
  people,
  onSay,
  onDone,
}: {
  me: string;
  current: Voice | null;
  /** Chosen beforehand, from their own panel. */
  to: string | null;
  people: { id: string; name: string; face: ReactNode }[];
  onSay: (text: string, to?: { id: string; name: string } | null) => Promise<boolean>;
  onDone: () => void;
}) {
  const [text, setText] = useState("");
  const [who, setWho] = useState(to);
  const [one, setOne] = useState(!!to);
  const [pending, setPending] = useState(false);
  const them = one ? people.find((p) => p.id === who) : undefined;
  const send = async (line: string, target: { id: string; name: string } | null = null) => {
    setPending(true);
    const sent = await onSay(line, target);
    setPending(false);
    if (sent) onDone();
  };
  return (
    <form
      className="overflow-y-auto px-5 pb-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() && !pending && (!one || them)) void send(text, them ?? null);
      }}
    >
      <fieldset>
        <legend className="sr-only">À qui ?</legend>
        <div className="flex flex-wrap gap-2">
          {[false, true].map((v) => (
            <label key={String(v)} className={`${CHOICE} px-4`}>
              <input type="radio" name="vg-say-to" className="sr-only" checked={one === v} onChange={() => setOne(v)} />
              {v ? "À quelqu'un" : "À tout le village"}
            </label>
          ))}
        </div>
      </fieldset>
      {one &&
        (people.length ? (
          <fieldset className="mt-3">
            <legend className="sr-only">À qui en particulier ?</legend>
            <div className="flex flex-wrap gap-2">
              {people.map((p) => (
                <label key={p.id} className={`${CHOICE} pr-4 pl-1`}>
                  <input type="radio" name="vg-say-who" className="sr-only" checked={who === p.id} onChange={() => setWho(p.id)} />
                  {p.face}
                  {p.name}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="mt-3 text-sm text-muted">Personne d&apos;autre n&apos;est connecté pour l&apos;instant.</p>
        ))}
      <label htmlFor="vg-say" className="mt-3 block text-sm text-muted">
        {one ? (them ? `${them.name} sera la seule personne à voir ta phrase : au-dessus de ta tête, ou directement sur son écran.` : "Choisis à qui parler.") : "Ta phrase s'affiche cinq minutes au-dessus de ta tête, et passe en haut de l'écran de tous ceux qui sont connectés."}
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
        <Button type="submit" disabled={pending || !text.trim() || (one && !them)}>
          {them ? `Envoyer à ${them.name}` : "Afficher la bulle"}
        </Button>
        {current && (
          <Button variant="ghost" disabled={pending} onClick={() => void send("")}>
            Effacer la bulle
          </Button>
        )}
      </div>
      {!one && (
        <section className="mt-5 border-t border-line pt-4">
          <h3 className="mb-3 text-sm font-bold">Depuis ton arrivée</h3>
          <ChatLog me={me} className="max-h-[38dvh]" />
        </section>
      )}
    </form>
  );
}
