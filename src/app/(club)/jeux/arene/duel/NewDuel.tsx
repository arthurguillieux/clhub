"use client";

import { useState, useTransition } from "react";
import { challengeAction } from "../../duel/actions";
import { createTableAction } from "../../perudo/actions";

const GOLD = "#f0b84a";
const TEAL = "#6fd6c2";

export interface Rec {
  won: number;
  lost: number;
  draw: number;
}

const played = (r: Rec) => r.won + r.lost + r.draw;
const rate = (r: Rec) => (played(r) === 0 ? 0 : r.won / played(r));
const pct = (r: Rec) => Math.round(rate(r) * 100);

/**
 * Lancer un défi : on choisit le jeu, puis la personne du club. Chacun affiche son bilan à ce jeu (victoires, défaites,
 * nuls, pourcentage de victoires) et on les range du plus dangereux au moins dangereux, pour savoir qui défier quand on
 * hésite. « Entre vous » donne le score des parties déjà jouées contre cette personne.
 */
export function NewDuel({
  games,
  members,
  records,
  versus,
  mine,
}: {
  /** `multi` : une table de 2 à 4 joueurs (on invite jusqu'à trois personnes). */
  games: { id: string; name: string; tagline: string; multi?: boolean }[];
  members: { id: string; name: string }[];
  /** `jeu:membre` → bilan de ce membre à ce jeu. */
  records: Record<string, Rec>;
  /** `jeu:membre` → mon score contre ce membre. */
  versus: Record<string, Rec>;
  /** `jeu` → mon bilan. */
  mine: Record<string, Rec>;
}) {
  const [game, setGame] = useState(games[0]?.id ?? "");
  const [who, setWho] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const rows = members
    .map((m) => ({ ...m, rec: records[`${game}:${m.id}`] ?? { won: 0, lost: 0, draw: 0 }, vs: versus[`${game}:${m.id}`] }))
    .sort((a, b) => {
      const pa = played(a.rec);
      const pb = played(b.rec);
      if ((pa === 0) !== (pb === 0)) return pa === 0 ? 1 : -1;
      return rate(b.rec) - rate(a.rec) || b.rec.won - a.rec.won || a.name.localeCompare(b.name, "fr");
    });
  const danger = rows[0] && played(rows[0].rec) >= 3 && rate(rows[0].rec) > 0 ? rows[0].id : null;
  const me = mine[game];
  const multi = games.find((g) => g.id === game)?.multi === true;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (multi) {
          if (!picked.length) return setError("Invite au moins une personne à ta table.");
          return start(async () => {
            const r = await createTableAction(picked);
            if (r.status === "error") setError(r.message);
          });
        }
        if (!who) return setError("Choisis la personne à défier.");
        start(async () => {
          const r = await challengeAction(who, game);
          if (r.status === "error") setError(r.message);
        });
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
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

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
          {multi ? "Qui inviter à ta table ?" : "Qui défier ?"}
        </legend>
        <p className="text-sm" style={{ color: "#d9c9a8" }}>
          {me && played(me) > 0 ? `Ton bilan : ${me.won} victoire${me.won > 1 ? "s" : ""}, ${me.lost} défaite${me.lost > 1 ? "s" : ""}${me.draw ? `, ${me.draw} nul${me.draw > 1 ? "s" : ""}` : ""}. ` : "Tu n’as pas encore joué à ce jeu. "}
          {multi ? "Choisis de 1 à 3 personnes. " : ""}Les plus dangereux sont en haut.
        </p>
        <ul className="grid gap-2">
          {rows.map((m) => {
            const n = played(m.rec);
            const on = multi ? picked.includes(m.id) : who === m.id;
            return (
              <li key={m.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border p-3" style={{ borderColor: on ? GOLD : "#6b3b33", background: on ? "rgba(240,184,74,.12)" : "rgba(0,0,0,.25)" }}>
                  {multi ? (
                    <input type="checkbox" name="who" value={m.id} checked={on} onChange={() => toggle(m.id)} disabled={!on && picked.length >= 3} className="size-5 accent-[#f0b84a]" />
                  ) : (
                    <input type="radio" name="who" value={m.id} checked={on} onChange={() => setWho(m.id)} className="accent-[#f0b84a]" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <b className="font-display text-lg uppercase tracking-wide">{m.name}</b>
                      {m.id === danger && (
                        <span className="rounded-full px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide" style={{ background: "#c23a30", color: "#f6ead2" }}>
                          Le plus dangereux
                        </span>
                      )}
                    </span>
                    <span className="block text-sm tabular-nums" style={{ color: "#d9c9a8" }}>
                      {n === 0 ? "Pas encore de partie" : `${m.rec.won} V · ${m.rec.lost} D${m.rec.draw ? ` · ${m.rec.draw} N` : ""}`}
                      {m.vs && played(m.vs) > 0 ? ` — entre vous : ${m.vs.won}–${m.vs.lost}${m.vs.draw ? ` (${m.vs.draw} nul${m.vs.draw > 1 ? "s" : ""})` : ""}` : ""}
                    </span>
                    {n > 0 && (
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(246,234,210,.15)" }} aria-hidden>
                        <span className="block h-full rounded-full" style={{ width: `${pct(m.rec)}%`, background: pct(m.rec) >= 60 ? "#ff6b57" : TEAL }} />
                      </span>
                    )}
                  </span>
                  {n > 0 && (
                    <span className="text-right font-display text-xl font-extrabold tabular-nums" style={{ color: GOLD }} aria-label={`${pct(m.rec)} pour cent de victoires`}>
                      {pct(m.rec)} %
                    </span>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <button type="submit" disabled={pending} className="min-h-11 rounded-full px-5 text-sm font-bold uppercase tracking-wide disabled:opacity-50" style={{ background: GOLD, color: "#2a1719" }}>
        {multi ? "Ouvrir la table" : "Lancer le défi"}
      </button>
      {error && (
        <p className="text-sm font-bold" style={{ color: "#ff9b8a" }} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
