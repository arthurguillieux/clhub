"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { miniOf } from "@/core/storage/coverMini";
import type { ClubGame } from "@/modules/recos/data/club";
import { matchesQuery } from "@/modules/recos/domain/shelves";
import { planGameNightAction } from "./actions";

/** The club's games to tick, who brings each, then a date: the game night is planned. */
export function GameNightPlanner({ games, today }: { games: ClubGame[]; today: string }) {
  const [q, setQ] = useState("");
  // Chosen games → who brings them (oneself first when one has it).
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("Soirée jeux");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const shown = games.filter((g) => matchesQuery(q, g.title, g.creator, ...g.owners.map((o) => o.name)));
  const toggle = (g: ClubGame) =>
    setChosen((c) => {
      const next = { ...c };
      if (next[g.recoId]) delete next[g.recoId];
      else next[g.recoId] = (g.owners.find((o) => o.me) ?? g.owners[0]!).memberId;
      return next;
    });
  const count = Object.keys(chosen).length;

  return (
    <div className="mt-6 flex flex-col gap-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Un jeu, un membre…"
        aria-label="Chercher un jeu"
        className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink sm:w-72"
      />
      <ul className="flex flex-col gap-2">
        {shown.map((g) => {
          const on = !!chosen[g.recoId];
          return (
            <li key={g.recoId} className={`flex items-center gap-3 rounded-card border p-3 ${on ? "border-cat-bricolage bg-cat-bricolage/10" : "border-line bg-surface"}`}>
              <input type="checkbox" checked={on} onChange={() => toggle(g)} aria-label={`Choisir ${g.title}`} className="h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]" />
              <Link href={`/recos/${g.recoId}`} className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-line-soft" tabIndex={-1} aria-hidden="true">
                {g.imagePath && (
                  // eslint-disable-next-line @next/next/no-img-element -- a game box's small copy
                  <img src={miniOf(g.imagePath) ?? undefined} alt="" className="h-full w-full object-cover" />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{g.title}</p>
                {on && g.owners.length > 1 ? (
                  <label className="mt-1 flex items-center gap-2 text-xs text-muted">
                    Qui l&apos;apporte ?
                    <select
                      value={chosen[g.recoId]}
                      onChange={(e) => setChosen((c) => ({ ...c, [g.recoId]: e.target.value }))}
                      className="min-h-9 rounded-md border border-line bg-surface px-2 text-xs text-ink"
                    >
                      {g.owners.map((o) => (
                        <option key={o.memberId} value={o.memberId}>
                          {o.me ? "Moi" : o.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="text-xs text-muted">Chez {g.owners.map((o) => (o.me ? "toi" : o.name)).join(", ")}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {count > 0 && (
        <section aria-label="La soirée" className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] flex flex-col gap-3 rounded-card border border-cat-bricolage bg-surface-raised p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] md:bottom-4">
          <p className="text-sm font-semibold text-ink">
            {count} jeu{count > 1 ? "x" : ""} pour la soirée
          </p>
          <div className="flex flex-wrap gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Le nom de la soirée" maxLength={150} className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm text-ink" />
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} aria-label="La date" className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm text-ink" />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="L'heure (optionnel)" className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm text-ink" />
          </div>
          {problem && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {problem}
            </p>
          )}
          <Button
            type="button"
            variant="accent"
            disabled={pending || !date || !title.trim()}
            onClick={() =>
              start(async () => {
                const r = await planGameNightAction({ title, eventDate: date, startTime: time, games: Object.entries(chosen).map(([recoId, bringerId]) => ({ recoId, bringerId })) });
                if (r?.status === "error") setProblem(r.message);
              })
            }
          >
            {pending ? "Un instant…" : "Mettre la soirée à l'agenda"}
          </Button>
        </section>
      )}
    </div>
  );
}
