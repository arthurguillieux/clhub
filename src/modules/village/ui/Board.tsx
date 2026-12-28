"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { notesAction, removeNoteAction, writeNoteAction } from "../actions";
import { AGORA_BOARD, NOTE_COLOR_NAMES, NOTE_COLORS } from "../domain/catalog";
import type { Note } from "../types";
import { reloadVillage } from "./store";

const MAX = 240;
const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

/** The cork board of a home: the words left there, and a new one. */
export function BoardBody({ home, mine, title }: { home: string; mine: boolean; title: string }) {
  return (
    <>
      <h2 className="shrink-0 px-5 pt-4 pr-14 pb-3 font-display text-xl font-extrabold">{title}</h2>
      <div className="min-h-0 overflow-y-auto px-5 pb-6">
        <Words home={home} mine={mine} />
      </div>
    </>
  );
}

/** What is pinned there, and what one pins. */
export function Words({ home, mine }: { home: string; mine: boolean }) {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [color, setColor] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = useCallback(
    () =>
      notesAction(home).then(
        (n) => {
          setNotes(n);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [home],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const reset = () => {
    setText("");
    setEditing(null);
  };
  const pin = () =>
    start(async () => {
      try {
        if (!(await writeNoteAction(home, text, color, editing ?? undefined))) throw new Error("refused");
        toast(editing ? "Mot modifié" : "Mot épinglé");
        reset();
        await Promise.all([load(), reloadVillage()]);
      } catch {
        toast("Le mot n'a pas pu être épinglé. Réessaie.");
      }
    });

  return (
    <>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) pin();
          }}
        >
          <label className="block text-sm font-semibold" htmlFor="vg-note">
            {editing ? "Modifier ton mot" : "Laisser un mot"}
          </label>
          <textarea
            id="vg-note"
            value={text}
            maxLength={MAX}
            rows={3}
            onChange={(e) => setText(e.target.value)}
            placeholder={home === AGORA_BOARD ? "Un mot pour tout le club…" : mine ? "Un coucou pour ceux qui passent…" : "Je suis passé te voir !"}
            className="mt-2 w-full rounded-xl border border-black/10 p-3 text-base text-[#3b3128] placeholder:text-[#3b3128]/60"
            style={{ background: NOTE_COLORS[color] }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Papier" className="flex gap-1.5">
              {NOTE_COLORS.map((c, i) => (
                <button key={c} type="button" aria-pressed={color === i} aria-label={NOTE_COLOR_NAMES[i]} title={NOTE_COLOR_NAMES[i]} onClick={() => setColor(i)} className={`h-10 w-10 rounded-full border-2 ${color === i ? "border-primary ring-2 ring-primary/50" : "border-line"}`} style={{ background: c }} />
              ))}
            </div>
            <span className="ml-auto flex gap-2">
              {editing && (
                <Button variant="ghost" onClick={reset}>
                  Annuler
                </Button>
              )}
              <Button type="submit" disabled={pending || !text.trim()}>
                {editing ? "Enregistrer" : "Épingler"}
              </Button>
            </span>
          </div>
        </form>
        {failed && (
          <p className="mt-4 text-sm text-muted">
            Les mots n&apos;ont pas pu être lus.{" "}
            <button type="button" className="min-h-11 underline" onClick={() => void load()}>
              Réessayer
            </button>
          </p>
        )}
        {notes?.length === 0 && <p className="mt-5 text-sm text-muted">Aucun mot pour l&apos;instant.</p>}
        <ul className="mt-5 space-y-3">
          {notes?.map((n) => (
            <li key={n.id}>
              <div className="rounded-md p-3 text-[#3b3128] shadow-md" style={{ background: NOTE_COLORS[n.color] ?? NOTE_COLORS[0] }}>
              <p className="text-[15px] break-words whitespace-pre-line">{n.text}</p>
              <p className="mt-2 text-xs opacity-80">
                {n.mine ? "Toi" : n.author}, le {day(n.at)}
              </p>
              </div>
              {n.removable && (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {n.mine && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setEditing(n.id);
                        setText(n.text);
                        setColor(n.color);
                        document.getElementById("vg-note")?.focus();
                      }}
                    >
                      Modifier
                    </Button>
                  )}
                  <ConfirmDeleteButton
                    quiet
                    question="Décrocher ce mot ?"
                    confirmLabel="Décrocher le mot"
                    triggerLabel="Décrocher"
                    pendingLabel="On décroche…"
                    onConfirm={async () => {
                      await removeNoteAction(n.id);
                      if (editing === n.id) reset();
                      await Promise.all([load(), reloadVillage()]);
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
    </>
  );
}
