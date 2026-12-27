"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { hearChat, keepQuiet, readChat, takeBack, useChat } from "./useChat";
import { say } from "./Say";

const hour = (at: number) => new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** What is said to the whole village goes by at the top of the screen, wherever one is in the club; a touch opens all of it. */
export function ChatLines() {
  const { fresh, quiet, reading } = useChat();
  const inVillage = usePathname().startsWith("/village");
  useEffect(() => hearChat(), []);
  if (!fresh.length || reading || (quiet && !inVillage)) return null;
  return (
    // In the village, under its buttons on a phone; elsewhere the last one only, for the page to stay in sight.
    <ul className={`flex max-w-full flex-col items-center gap-1.5 ${inVillage ? "max-md:mt-14" : ""}`}>
      {fresh.slice(inVillage ? 0 : -1).map((l) => (
        <li key={l.id} className="vg-passes max-w-full">
          <button
            type="button"
            onClick={() => readChat(true)}
            title="Lire toute la discussion"
            className="pointer-events-auto max-w-[min(34rem,calc(100vw-1.5rem))] rounded-2xl bg-[#14141d]/90 px-3.5 py-2 text-left text-sm leading-snug text-white shadow-lg [overflow-wrap:anywhere] hover:bg-[#14141d]"
          >
            <b className="text-[#ffe2a0]">{l.name}</b> <span className="sr-only">à tout le village :</span> {l.text}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** All that was said since I arrived, and my own line to add to it. */
export function ChatWindow({ me }: { me: string }) {
  const { lines, reading, quiet } = useChat();
  const box = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const d = box.current;
    if (!d) return;
    if (reading && !d.open) d.showModal();
    if (!reading && d.open) d.close();
  }, [reading]);
  // The last one is at the bottom, as everywhere.
  useEffect(() => {
    if (reading) list.current?.scrollTo(0, list.current.scrollHeight);
  }, [reading, lines.length]);
  const close = () => readChat(false);
  return (
    <dialog
      ref={box}
      aria-label="La discussion du village"
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60"
    >
      {reading && (
        <div className="flex max-h-[80dvh] flex-col p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold">La discussion du village</h2>
            <button type="button" onClick={close} aria-label="Fermer" className="-m-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">
              ✕
            </button>
          </div>
          {lines.length ? (
            <ol ref={list} className="mt-3 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">
              {lines.map((l) => (
                <li key={l.id} className="flex items-start gap-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="text-xs text-muted">
                      <b className="text-sm text-ink">{l.by === me ? "Toi" : l.name}</b>, {hour(l.at)}
                    </span>
                    <span className="block text-base leading-snug [overflow-wrap:anywhere]">{l.text}</span>
                  </span>
                  {l.by === me && (
                    <button type="button" onClick={() => void takeBack(l.id)} aria-label={`Retirer « ${l.text} »`} className="min-h-11 shrink-0 rounded-full px-2 text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
                      Retirer
                    </button>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-muted">Rien n&apos;a encore été dit depuis ton arrivée. Lance la conversation !</p>
          )}
          <form
            className="mt-4 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!text.trim() || pending) return;
              setPending(true);
              const sent = await say(text);
              setPending(false);
              if (sent) setText("");
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={80}
              autoComplete="off"
              enterKeyHint="send"
              aria-label="Ta phrase, pour tout le village"
              placeholder="À tout le village"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-surface-raised px-4 text-base"
            />
            <Button type="submit" disabled={pending || !text.trim()}>
              Envoyer
            </Button>
          </form>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-muted">
            <input type="checkbox" checked={!quiet} onChange={(e) => keepQuiet(!e.target.checked)} className="h-5 w-5 accent-[var(--color-primary)]" />
            Afficher les messages aussi en dehors du village
          </label>
        </div>
      )}
    </dialog>
  );
}
