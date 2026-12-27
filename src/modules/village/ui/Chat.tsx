"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { ChatFace } from "./ChatFace";
import { ChatLog } from "./ChatLog";
import { hearChat, keepQuiet, readChat, useChat } from "./useChat";
import { sayToAll } from "./Say";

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
            className="pointer-events-auto flex max-w-[min(34rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-2xl bg-[#14141d]/90 py-1.5 pr-3.5 pl-2 text-left text-sm leading-snug text-white shadow-lg [overflow-wrap:anywhere] hover:bg-[#14141d]"
          >
            <ChatFace line={l} className="h-10 w-10 text-base" />
            <span className="min-w-0">
              <b className="text-[#ffe2a0]">{l.name}</b> <span className="sr-only">à tout le village :</span> {l.text}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** All that was said since I arrived, and my own line to add to it. */
export function ChatWindow({ me }: { me: string }) {
  const { reading, quiet } = useChat();
  const box = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  // Closed before it goes, for the focus to come back where it was.
  useLayoutEffect(() => {
    const d = box.current;
    d?.showModal();
    return () => d?.close();
  }, [reading]);
  if (!reading) return null;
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
      <div className="flex max-h-[80dvh] flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold">La discussion du village</h2>
          <button type="button" onClick={close} aria-label="Fermer" className="-m-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">
            ✕
          </button>
        </div>
        <ChatLog me={me} className="mt-3 min-h-0 flex-1" />
        <form
          className="mt-4 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim() || pending) return;
            setPending(true);
            const sent = await sayToAll(me, text);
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
    </dialog>
  );
}
