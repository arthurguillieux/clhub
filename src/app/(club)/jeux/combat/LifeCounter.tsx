"use client";

import { useEffect, useState } from "react";
import { DAMAGE_COLORS } from "@/modules/jeux/domain/damage";
import { LIFE_STARTS, LIFE_PLAYERS, bigSteps, changeLife, isOut, newLife, readLife, restartLife, setCount, setStart, undoLife, type LifeState } from "@/modules/jeux/domain/life";
import { INK, SKIN, YELLOW } from "../degats/skins";

const STORAGE_KEY = "clhub:jeux:vie";

const pill = "min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";
const pillOff = { background: "rgba(255,255,255,.12)", border: "2px solid rgba(255,255,255,.35)" };
const pillOn = { background: "rgba(255,203,5,.18)", border: `2px solid ${YELLOW}`, color: YELLOW };
const sign = (d: number) => (d > 0 ? `+${d}` : `−${Math.abs(d)}`);

export function LifeCounter() {
  const [state, setState] = useState<LifeState>(() => newLife());
  const [hydrated, setHydrated] = useState(false);
  const [custom, setCustom] = useState<string | null>(null);

  useEffect(() => {
    // Read after mount only: on the server there is no storage, and reading it earlier would not match what the server drew.
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
      if (raw) setState(readLife(JSON.parse(raw)));
    } catch {
      // Blocked or corrupt storage: start from the default.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the counters still work, they just are not kept.
    }
  }, [state, hydrated]);

  const { count, start } = state;
  const shown = Array.from({ length: count }, (_, i) => i);
  const big = bigSteps(start);
  const solo = count === 1;
  const isCustom = !LIFE_STARTS.some((s) => s === start);
  const last = state.history[state.history.length - 1];

  const rename = (i: number, name: string) => setState((s) => ({ ...s, names: s.names.map((n, k) => (k === i ? name : n)) }));
  const recolor = (i: number) => setState((s) => ({ ...s, colors: s.colors.map((c, k) => (k === i ? DAMAGE_COLORS[(DAMAGE_COLORS.indexOf(c) + 1) % DAMAGE_COLORS.length]! : c)) }));
  const applyCustom = () => {
    const n = Number(custom);
    if (Number.isFinite(n) && n >= 1) setState((s) => setStart(s, n));
    setCustom(null);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 pb-4 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-extrabold uppercase tracking-[.2em] text-white/75">On part de</span>
        <div role="group" aria-label="Total de départ" className="ml-auto flex flex-wrap gap-2">
          {LIFE_STARTS.map((s) => (
            <button key={s} type="button" aria-pressed={start === s} onClick={() => setState((v) => setStart(v, s))} className={pill} style={start === s ? pillOn : pillOff}>
              {s.toLocaleString("fr-FR")}
            </button>
          ))}
          <button type="button" aria-pressed={isCustom || custom !== null} onClick={() => setCustom((c) => (c === null ? String(start) : null))} className={pill} style={isCustom || custom !== null ? pillOn : pillOff}>
            {isCustom && custom === null ? `${start.toLocaleString("fr-FR")} ✎` : "Autre…"}
          </button>
        </div>
      </div>
      {custom !== null && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyCustom();
          }}
          className="flex items-center gap-2"
        >
          <input
            aria-label="Total de départ, au choix"
            inputMode="numeric"
            autoFocus
            value={custom}
            onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 5))}
            className="min-h-11 min-w-0 flex-1 rounded-full px-4 text-base font-bold text-white"
            style={{ background: "rgba(0,0,0,.28)", border: "2px solid rgba(255,255,255,.4)" }}
          />
          <button type="submit" className={pill} style={pillOn}>
            Partir de ce total
          </button>
          <button type="button" onClick={() => setCustom(null)} className={pill} style={pillOff}>
            Fermer
          </button>
        </form>
      )}

      <div className="flex items-center gap-2">
        <span className="text-xs font-extrabold uppercase tracking-[.2em] text-white/75">Joueurs</span>
        <div role="group" aria-label="Nombre de joueurs" className="ml-auto flex gap-2">
          {Array.from({ length: LIFE_PLAYERS }, (_, k) => k + 1).map((n) => (
            <button key={n} type="button" aria-pressed={count === n} onClick={() => setState((s) => setCount(s, n))} className={`${pill} min-w-11 px-0`} style={count === n ? pillOn : pillOff}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-2.5 ${solo ? "grid-cols-1" : "grid-cols-2"}`}>
        {shown.map((i) => {
          const skin = SKIN[state.colors[i]!];
          const life = state.life[i]!;
          const out = isOut(life);
          return (
            <section key={i} aria-label={`Vie de ${state.names[i]}`} className="flex min-w-0 flex-col gap-2 rounded-3xl p-3" style={{ background: `linear-gradient(180deg, ${skin.from}, ${skin.to})`, border: `3px solid ${skin.edge}`, opacity: out ? 0.6 : 1 }}>
              <div className="flex items-center gap-2">
                <input
                  aria-label={`Nom du joueur ${i + 1}`}
                  value={state.names[i]}
                  onChange={(e) => rename(i, e.target.value)}
                  className="min-h-11 min-w-0 flex-1 rounded-full px-3 text-sm font-extrabold text-white"
                  style={{ background: "rgba(0,0,0,.28)", border: "2px solid rgba(255,255,255,.35)" }}
                />
                <button
                  type="button"
                  onClick={() => recolor(i)}
                  aria-label={`Changer la couleur de ${state.names[i]} (${skin.name})`}
                  className="h-11 w-11 shrink-0 rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{ background: "conic-gradient(#e8412f, #3a6be0, #2fae5f, #8e55e0, #e2569c, #3a3f52, #e8412f)", border: "3px solid #fff" }}
                />
              </div>
              <p role="status" aria-label={`Points de vie de ${state.names[i]}`} className="m-0 text-center font-display font-black leading-none tabular-nums" style={{ fontSize: solo ? "min(30vw, 9rem)" : start >= 10000 ? "2.6rem" : "min(15vw, 4.2rem)", color: YELLOW, WebkitTextStroke: `4px ${INK}`, paintOrder: "stroke fill", textShadow: `0 4px 0 ${INK}` }}>
                {life.toLocaleString("fr-FR")}
              </p>
              <p className="m-0 min-h-3.5 text-center text-[11px] font-extrabold uppercase tracking-[.2em] text-white">{out ? "Hors jeu" : ""}</p>
              <Row name={state.names[i]!} steps={[1]} onChange={(d) => setState((s) => changeLife(s, i, d))} solo={solo} out={out} />
              <Row name={state.names[i]!} steps={big} onChange={(d) => setState((s) => changeLife(s, i, d))} solo={solo} out={out} small />
            </section>
          );
        })}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => setState(undoLife)} disabled={!last} className={`${pill} flex-1 disabled:opacity-35`} style={pillOff}>
          ↶ Un coup en arrière
        </button>
        <button type="button" onClick={() => setState(restartLife)} className={`${pill} flex-1`} style={pillOff}>
          Recommencer
        </button>
      </div>
      <p aria-live="polite" className="m-0 rounded-2xl px-3 py-2 text-sm text-white/90" style={{ background: "rgba(0,0,0,.28)" }}>
        {state.history.length ? (
          [...state.history]
            .slice(-4)
            .reverse()
            .map((h, k) => (
              <span key={k} className="block">
                <b style={{ color: YELLOW }}>{state.names[h.i]}</b> {sign(h.d)}
              </span>
            ))
        ) : (
          "Aucun changement pour l'instant."
        )}
      </p>
    </div>
  );
}

/** A row of − / + buttons: one amount (1, or the big steps), a minus then a plus for each. */
function Row({ name, steps, onChange, solo, out, small }: { name: string; steps: number[]; onChange: (d: number) => void; solo: boolean; out: boolean; small?: boolean }) {
  return (
    <div className="flex gap-2">
      {steps.map((st) => (
        <div key={st} className="flex flex-1 gap-2">
          {[-1, 1].map((dir) => (
            <button
              key={dir}
              type="button"
              disabled={dir < 0 && out}
              aria-label={`${dir < 0 ? "Retirer" : "Ajouter"} ${st.toLocaleString("fr-FR")} point${st > 1 ? "s" : ""} de vie à ${name}`}
              onClick={() => onChange(dir * st)}
              className="min-w-0 flex-1 rounded-2xl font-black leading-none transition-transform active:scale-95 disabled:opacity-35 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{
                minHeight: small ? 44 : solo ? 72 : 52,
                fontSize: small ? 16 : solo ? 34 : 22,
                background: dir > 0 ? YELLOW : "rgba(255,255,255,.14)",
                color: dir > 0 ? INK : "#fff",
                border: dir > 0 ? "3px solid #fff3b0" : "3px solid rgba(255,255,255,.55)",
                boxShadow: dir > 0 ? "0 4px 0 #b8900a" : "0 4px 0 rgba(0,0,0,.28)",
              }}
            >
              {dir < 0 ? "−" : "+"}
              {st.toLocaleString("fr-FR")}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
