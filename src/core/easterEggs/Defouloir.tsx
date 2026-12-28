"use client";

import { useEffect, useRef, useState } from "react";
import { type Tool, type Wreck, wreck } from "./wreck";

const TOOLS: { k: Tool; icon: string; name: string }[] = [
  { k: "hammer", icon: "🔨", name: "Marteau" },
  { k: "gun", icon: "🔫", name: "Pistolet" },
  { k: "bomb", icon: "💣", name: "Bombe" },
  { k: "paint", icon: "🎨", name: "Peinture" },
  { k: "fire", icon: "🔥", name: "Feu" },
];
/** Those one drags across the page. */
const SPREADS: Tool[] = ["paint", "fire"];
const SCROLLS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];
const button = "flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold";
const off = "border-white/20 bg-white/10 text-white hover:bg-white/20";

/**
 * What the old code brings back: the page one is on, and five ways to take it out on it. A modal dialog, so that nothing
 * of the page can be pressed by mistake meanwhile; everything is back in place on the way out.
 */
export function Defouloir({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    marks = useRef<HTMLCanvasElement>(null),
    air = useRef<HTMLCanvasElement>(null),
    it = useRef<Wreck | null>(null),
    held = useRef(0);
  const [tool, setTool] = useState<Tool>("hammer"),
    [sound, setSound] = useState(true),
    [begun, setBegun] = useState(false);

  useEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    const mine = (it.current = wreck(d, marks.current!, air.current!, matchMedia("(prefers-reduced-motion: reduce)").matches));
    // The page stays where it is: what is broken is broken there.
    const stay = (e: Event) => e.preventDefault();
    d.addEventListener("wheel", stay, { passive: false });
    addEventListener("popstate", onClose);
    return () => {
      mine.close();
      it.current = null;
      d.removeEventListener("wheel", stay);
      removeEventListener("popstate", onClose);
    };
  }, [onClose]);

  function strike(e: React.PointerEvent) {
    held.current = performance.now();
    setBegun(true);
    it.current?.strike(tool, e.clientX, e.clientY);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const n = Number(e.key);
    if (n >= 1 && n <= TOOLS.length) setTool(TOOLS[n - 1]!.k);
    else if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey) it.current?.repair();
    else if (SCROLLS.includes(e.key)) e.preventDefault();
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Le défouloir"
      onKeyDown={onKeyDown}
      onClose={onClose}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none touch-none select-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      <canvas ref={marks} className="pointer-events-none absolute inset-0 size-full" />
      <canvas
        ref={air}
        data-testid="defouloir"
        className="absolute inset-0 size-full cursor-crosshair"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          strike(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId) && SPREADS.includes(tool) && performance.now() - held.current > 60) strike(e);
        }}
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] flex flex-col items-center gap-2 px-2">
        {!begun && <p className="rounded-full bg-black/85 px-4 py-2 text-center text-sm font-semibold text-white">Défoule-toi ! Rien n&apos;est cassé pour de vrai.</p>}
        <div className="pointer-events-auto flex flex-wrap justify-center gap-1.5 rounded-2xl border border-white/20 bg-black/85 p-2 text-white shadow-2xl">
          {TOOLS.map((t) => (
            <button key={t.k} type="button" aria-pressed={tool === t.k} onClick={() => setTool(t.k)} className={`${button} ${tool === t.k ? "border-[#ff8a70] bg-[#b3402b] text-white" : off}`}>
              <span aria-hidden="true">{t.icon}</span>
              <span className="max-sm:sr-only">{t.name}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSound(!sound);
              it.current?.sound(!sound);
            }}
            className={`${button} ${off}`}
          >
            <span aria-hidden="true">{sound ? "🔊" : "🔇"}</span>
            <span className="sr-only">{sound ? "Couper le son" : "Remettre le son"}</span>
          </button>
          <button type="button" onClick={() => it.current?.repair()} className={`${button} ${off}`}>
            <span aria-hidden="true">🔧</span>Réparer
          </button>
          <button type="button" onClick={() => dialog.current?.close()} className={`${button} ${off}`}>
            Quitter
          </button>
        </div>
      </div>
    </dialog>
  );
}
