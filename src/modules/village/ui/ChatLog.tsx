"use client";

import { useEffect, useRef } from "react";
import { ChatFace } from "./ChatFace";
import { takeBack, useChat } from "./useChat";

const hour = (at: number) => new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** All that was said to the whole village since I arrived, for whoever was away for a moment. */
export function ChatLog({ me, className = "" }: { me: string; className?: string }) {
  const { lines } = useChat();
  const list = useRef<HTMLOListElement>(null);
  // The last one is at the bottom, as everywhere.
  useEffect(() => {
    list.current?.scrollTo(0, list.current.scrollHeight);
  }, [lines.length]);
  if (!lines.length) return <p className={`text-sm text-muted ${className}`}>Rien n&apos;a encore été dit depuis ton arrivée. Lance la conversation !</p>;
  return (
    <ol ref={list} aria-label="Ce qui s'est dit depuis ton arrivée" tabIndex={0} className={`flex flex-col gap-2.5 overflow-y-auto ${className}`}>
      {lines.map((l) => (
        <li key={l.id} className="flex items-start gap-2.5 text-sm">
          <ChatFace line={l} className="h-10 w-10 text-base" />
          <span className="min-w-0 flex-1">
            <span className="text-xs text-muted">
              <b className="text-sm text-ink">{l.by === me ? "Toi" : l.name}</b>, {hour(l.at)}
            </span>
            <span className="block text-base leading-snug [overflow-wrap:anywhere]">{l.text}</span>
          </span>
          {l.by === me && (
            <button type="button" onClick={() => void takeBack(l.id)} aria-label={`Supprimer « ${l.text} » pour tout le monde`} className="min-h-11 shrink-0 rounded-full px-2 text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
              Supprimer
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}
