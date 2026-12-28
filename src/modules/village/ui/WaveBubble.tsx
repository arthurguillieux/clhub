"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { toast } from "@/core/ui/components/Toaster";
import { hearWaves, waveSeen, usePresence } from "@/core/presence/store";
import { waveAction } from "../actions";
import { ChatLines } from "./Chat";
import { say } from "./Say";
import { TrainCall } from "./TrainCall";

const STAYS_MS = 9000;
/** Words take longer to read, and call for an answer. */
const SPOKEN_MS = 25_000;

/** « Léa te fait coucou », at the top of whatever page one is on: no sound, nothing paused, and gone by itself. */
export function WaveBubble() {
  const [wave] = usePresence().waves;
  const [held, setHeld] = useState(false);
  useEffect(() => hearWaves(), []);
  const done = useEffectEvent(() => {
    if (wave) waveSeen(wave.id);
  });
  const id = wave?.id;
  const spoken = !!wave?.text;
  useEffect(() => {
    if (!id || held) return;
    const t = setTimeout(() => done(), spoken ? SPOKEN_MS : STAYS_MS);
    return () => clearTimeout(t);
  }, [id, held, spoken]);

  const close = () => {
    setHeld(false);
    if (wave) waveSeen(wave.id);
  };
  const answer = () => {
    if (!wave) return;
    const { from, name } = wave;
    close();
    waveAction(from, true).then(
      (r) => toast(r === "now" || r === "later" ? `Coucou renvoyé à ${name}` : "Ce coucou n'est plus d'actualité."),
      () => toast("Le coucou n'est pas parti. Réessaie."),
    );
  };

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-[60] flex flex-col items-center gap-2 px-3 print:hidden">
      {wave && (
        <div
          key={wave.id}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
          onPointerLeave={(e) => !e.currentTarget.contains(document.activeElement) && setHeld(false)}
          className="vg-hello pointer-events-auto flex max-w-full items-start gap-1 text-sm"
        >
          {wave.portrait ? (
            // eslint-disable-next-line @next/next/no-img-element -- their villager, drawn a moment ago
            <img src={wave.portrait} alt="" className="h-24 w-24 shrink-0 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] motion-safe:animate-[vg-hop_0.6s_ease-out_3]" />
          ) : wave.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- a small avatar
            <img src={wave.image} alt="" className="mr-3 h-14 w-14 shrink-0 rounded-full object-cover shadow-lg" />
          ) : (
            <span aria-hidden="true" className="mr-3 grid h-14 w-14 shrink-0 place-items-center rounded-full text-xl font-bold text-[#08080d] shadow-lg" style={{ background: avatarColor(wave.name) }}>
              {avatarInitial(wave.name)}
            </span>
          )}
          <div className="relative mt-1 min-w-0 rounded-2xl bg-[#fffaea] py-2 pr-9 pl-3.5 text-[#3b3128] shadow-xl before:absolute before:top-5 before:-left-2 before:border-y-8 before:border-r-10 before:border-y-transparent before:border-r-[#fffaea] before:content-['']">
            {wave.text ? (
              <Spoken from={wave.from} name={wave.name} text={wave.text} onHold={() => setHeld(true)} onDone={close} />
            ) : (
              <>
                <p className="font-display text-lg leading-tight font-extrabold">
                  Coucou{wave.reply ? " à toi" : ""} ! <span aria-hidden="true">👋</span>
                </p>
                <p className="text-xs leading-snug">
                  <b>{wave.name}</b> {wave.reply ? "te répond" : "te fait coucou"} depuis le village
                </p>
                {!wave.reply && (
                  <button type="button" onClick={answer} className="mt-1.5 min-h-10 rounded-full bg-[#1f7a55] px-3.5 text-sm font-bold text-white hover:bg-[#17603f]">
                    Répondre coucou
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={close} aria-label="Fermer" className="absolute top-0 right-0 grid h-10 w-10 place-items-center rounded-full text-[#6b5b4a] hover:text-black">
              ✕
            </button>
          </div>
        </div>
      )}
      <TrainCall />
      <ChatLines />
    </div>
  );
}

/** What someone tells me alone, and my answer, written right there: it goes back to them alone. */
function Spoken({ from, name, text, onHold, onDone }: { from: string; name: string; text: string; onHold: () => void; onDone: () => void }) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <>
      <p className="text-xs leading-snug">
        <b>{name}</b> te dit, à toi seulement :
      </p>
      <p className="text-base leading-snug font-bold [overflow-wrap:anywhere]">{text}</p>
      {answer === null ? (
        <button
          type="button"
          onClick={() => {
            onHold();
            setAnswer("");
          }}
          className="mt-1.5 min-h-10 rounded-full bg-[#1f7a55] px-3.5 text-sm font-bold text-white hover:bg-[#17603f]"
        >
          Répondre
        </button>
      ) : (
        <form
          className="mt-1.5 flex flex-wrap gap-1.5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!answer.trim() || pending) return;
            setPending(true);
            const sent = await say(answer, { id: from, name });
            setPending(false);
            if (sent) onDone();
          }}
        >
          <input autoFocus aria-label={`Ta réponse à ${name}`} maxLength={80} value={answer} onChange={(e) => setAnswer(e.target.value)} className="min-h-10 min-w-0 grow basis-52 rounded-full border border-[#cdbfa6] bg-white px-3 text-base text-[#3b3128]" />
          <button type="submit" disabled={pending || !answer.trim()} className="min-h-10 shrink-0 rounded-full bg-[#1f7a55] px-3.5 text-sm font-bold text-white hover:bg-[#17603f] disabled:opacity-50">
            Envoyer
          </button>
        </form>
      )}
    </>
  );
}
