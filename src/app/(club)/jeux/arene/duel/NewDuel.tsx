"use client";

import { useState, useTransition } from "react";
import { challengeAction } from "../../duel/actions";

const GOLD = "#f0b84a";

/** Lancer un défi : on choisit le jeu et la personne du club qu'on défie. Elle est prévenue et répond de son côté. */
export function NewDuel({ games, members }: { games: { id: string; name: string; tagline: string }[]; members: { id: string; name: string }[] }) {
  const [game, setGame] = useState(games[0]?.id ?? "");
  const [who, setWho] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!who) return setError("Choisis la personne à défier.");
        start(async () => {
          const r = await challengeAction(who, game);
          if (r.status === "error") setError(r.message);
        });
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
          Le jeu
        </legend>
        {games.map((g) => (
          <label key={g.id} className="flex cursor-pointer items-start gap-3 rounded-2xl border p-3" style={{ borderColor: game === g.id ? GOLD : "#6b3b33", background: game === g.id ? "rgba(240,184,74,.12)" : "rgba(0,0,0,.25)" }}>
            <input type="radio" name="game" value={g.id} checked={game === g.id} onChange={() => setGame(g.id)} className="mt-1 accent-[#f0b84a]" />
            <span>
              <b className="block font-display text-lg uppercase tracking-wide">{g.name}</b>
              <span className="text-sm" style={{ color: "#d9c9a8" }}>
                {g.tagline}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="grid gap-1">
        <span className="text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
          Qui défier ?
        </span>
        <select value={who} onChange={(e) => setWho(e.target.value)} className="min-h-11 rounded-xl border px-3" style={{ background: "#120b0c", color: "#f6ead2", borderColor: "#6b3b33" }}>
          <option value="">— Choisis quelqu’un du club —</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={pending} className="min-h-11 rounded-full px-5 text-sm font-bold uppercase tracking-wide disabled:opacity-50" style={{ background: GOLD, color: "#2a1719" }}>
        Lancer le défi
      </button>
      {error && (
        <p className="text-sm font-bold" style={{ color: "#ff9b8a" }} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
