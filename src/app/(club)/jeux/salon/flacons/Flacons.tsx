"use client";

import { useState } from "react";
import { isSolved, makeFlacons, pour, specOf, type Tubes } from "@/modules/salon/domain/flacons";
import { LevelBar } from "../LevelBar";
import { LIQUIDS, P, SERIF } from "../palette";
import { useLevels } from "../useLevels";

const KEY = "salon-flacons-v1";

/** One level: the tubes on their shelves. Re-mounted (key) whenever the level changes. */
function Shelves({ level, onSolved, onNext, hasNext }: { level: number; onSolved: () => void; onNext: () => void; hasNext: boolean }) {
  const [tubes, setTubes] = useState<Tubes>(() => makeFlacons(level));
  const [sel, setSel] = useState<number | null>(null);
  const [hist, setHist] = useState<Tubes[]>([]);
  const solved = isSolved(tubes);
  const rows = specOf(level).rows;
  const widest = Math.max(...rows);
  const height = rows.length === 1 ? 150 : rows.length === 2 ? 118 : 92;

  function tap(i: number) {
    if (solved) return;
    if (sel === null) {
      if (tubes[i]!.length > 0) setSel(i);
      return;
    }
    if (sel === i) return setSel(null);
    const next = pour(tubes, sel, i);
    if (next) {
      setHist((h) => [...h, tubes]);
      setTubes(next);
      setSel(null);
      if (isSolved(next)) onSolved();
    } else setSel(tubes[i]!.length > 0 ? i : null);
  }

  const restart = () => {
    setTubes(makeFlacons(level));
    setHist([]);
    setSel(null);
  };
  const undo = () => {
    const last = hist[hist.length - 1];
    if (!last) return;
    setTubes(last);
    setHist((h) => h.slice(0, -1));
    setSel(null);
  };

  let k = 0;
  const btn = "min-h-11 rounded-full border-[1.5px] px-4 text-sm font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <>
      <div className="mt-3 flex flex-col gap-1.5 rounded-[1.2rem] border-[1.5px] px-1.5 pb-1.5 pt-2.5" style={{ background: P.paper, borderColor: "#e6dcc5" }}>
        {rows.map((n, ri) => (
          <div key={ri} className="grid items-end gap-1 px-1 pt-5" style={{ gridTemplateColumns: `repeat(${widest}, 1fr)`, background: `linear-gradient(180deg, transparent calc(100% - 10px), ${P.wood} calc(100% - 10px))` }}>
            {Array.from({ length: n }, () => {
              const i = k++;
              const t = tubes[i]!;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => tap(i)}
                  aria-label={`Flacon ${i + 1}${sel === i ? ", choisi" : ""}`}
                  aria-pressed={sel === i}
                  className="relative w-full max-w-11 justify-self-center transition-transform focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ transform: sel === i ? "translateY(-18px)" : undefined, outlineColor: P.sageD }}
                >
                  <span className="block h-[7px] rounded-t-md border-2 border-b-0" style={{ margin: "0 -3px", background: "#e9f1f5", borderColor: "rgba(109,147,173,.55)" }} />
                  <span
                    className="relative flex flex-col-reverse overflow-hidden rounded-b-[22px] border-2 border-t-0 p-0.5"
                    style={{ height, borderColor: "rgba(109,147,173,.55)", background: "linear-gradient(90deg, rgba(255,255,255,.7), rgba(255,255,255,.25) 40%, rgba(255,255,255,.5))" }}
                  >
                    {t.map((c, j) => (
                      <span key={j} className={`block h-1/4 ${j === 0 ? "rounded-b-[18px]" : ""}`} style={{ background: LIQUIDS[c], borderTop: "1.5px solid rgba(255,255,255,.7)", boxShadow: "inset 0 -3px 0 rgba(0,0,0,.08)" }} />
                    ))}
                    <span aria-hidden className="pointer-events-none absolute bottom-[18px] left-[5px] top-1.5 w-[5px] rounded-full" style={{ background: "rgba(255,255,255,.7)" }} />
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p role="status" className={`mt-3 min-h-7 text-center text-lg ${SERIF}`} style={{ color: P.sageInk }}>
        {solved ? "Chaque couleur a trouvé son flacon 🧪" : ""}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" className={btn} style={{ background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }} onClick={undo} disabled={hist.length === 0 || solved}>
          Un coup en arrière
        </button>
        <button type="button" className={btn} style={{ background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }} onClick={restart}>
          Recommencer
        </button>
        {solved && hasNext && (
          <button type="button" className={btn} style={{ background: P.sky, borderColor: P.skyD, color: P.sageInk, outlineColor: P.sageD }} onClick={onNext}>
            Niveau suivant
          </button>
        )}
      </div>
    </>
  );
}

export function Flacons() {
  const { levels, go, finish } = useLevels(KEY);
  const spec = specOf(levels.cur);
  const total = spec.rows.reduce((a, b) => a + b, 0);
  return (
    <div>
      <h1 className={`text-3xl leading-tight ${SERIF}`} style={{ color: P.sageInk }}>
        Les flacons
      </h1>
      <p className="mt-1 mb-3 text-sm" style={{ color: P.muted }}>
        Touche un flacon, puis un autre : la couche du dessus se verse dessus si c’est la même couleur (ou s’il est vide). Chaque flacon doit finir d’une seule couleur.
      </p>
      <LevelBar level={levels.cur} best={levels.best} onGo={go} />
      <p className="mt-1.5 text-center text-sm" style={{ color: P.muted }}>
        {spec.colors} couleurs · {total} flacons sur {spec.rows.length} étagère{spec.rows.length > 1 ? "s" : ""}
      </p>
      <Shelves key={levels.cur} level={levels.cur} hasNext onSolved={() => finish(levels.cur)} onNext={() => go(levels.cur + 1)} />
    </div>
  );
}
