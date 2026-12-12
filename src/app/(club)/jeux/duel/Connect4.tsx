"use client";

import { COLS, ROWS, dropRow, type Connect4State } from "@/modules/duel/domain/connect4";

const RED = "#ff6b57";
const YELLOW = "#f0b84a";
const GOLD = "#f0b84a";

export const DISC_COLOR = { R: RED, Y: YELLOW } as const;

/** La grille de Puissance 4 : une colonne = un bouton, qui lâche le pion tout en bas. */
export function Connect4Board({ state, canPlay, pending, onPlay }: { state: Connect4State; canPlay: boolean; pending: boolean; onPlay: (col: number) => void }) {
  return (
    <div className="mx-auto w-full max-w-[24rem] rounded-2xl border-2 p-2" style={{ background: "#1c2a4a", borderColor: "#34508a" }} role="group" aria-label="La grille de Puissance 4">
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: COLS }, (_, col) => {
          const open = canPlay && !pending && !state.over && dropRow(state.cells, col) !== null;
          return (
            <button
              key={col}
              type="button"
              disabled={!open}
              onClick={() => onPlay(col)}
              aria-label={`Colonne ${col + 1}${dropRow(state.cells, col) === null ? ", pleine" : ""}`}
              className="grid gap-1.5 rounded-lg py-0.5 focus-visible:outline-2 focus-visible:outline-offset-1 enabled:hover:bg-white/10 disabled:cursor-default"
              style={{ outlineColor: GOLD }}
            >
              {Array.from({ length: ROWS }, (_, row) => {
                const c = row * COLS + col;
                const disc = state.cells[c];
                const inLine = state.line?.includes(c) ?? false;
                return (
                  <span
                    key={row}
                    aria-hidden
                    className="aspect-square rounded-full"
                    style={{
                      background: disc ? DISC_COLOR[disc] : "#0c1426",
                      boxShadow: inLine ? "0 0 0 3px #fff1c9, 0 0 12px #fff1c9" : state.last === c ? "0 0 0 2px rgba(255,255,255,.55)" : "inset 0 2px 5px rgba(0,0,0,.55)",
                    }}
                  />
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
}
