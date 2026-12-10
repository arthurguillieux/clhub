"use client";

import { useRef, useState } from "react";

/**
 * The control deck under the cabinet's screen. It looks like scenery, and it types like a keyboard: some old
 * codes can be played on it (the site's own listener does the rest, see KonamiListener).
 */
const type = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key }));
const round = "size-8 touch-manipulation select-none rounded-full text-sm leading-none shadow-[0_4px_0_rgba(0,0,0,0.5)] active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.5)]";

export function Deck() {
  const from = useRef<{ x: number; y: number } | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // A push of the stick, or a tap on the side wanted.
  function release(e: React.PointerEvent<HTMLElement>) {
    const start = from.current;
    from.current = null;
    if (!start) return;
    let dx = e.clientX - start.x;
    let dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 10) {
      const box = e.currentTarget.getBoundingClientRect();
      dx = e.clientX - (box.left + box.width / 2);
      dy = e.clientY - (box.top + box.height / 2);
    }
    const across = Math.abs(dx) > Math.abs(dy);
    type(across ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp");
    setTilt(across ? { x: Math.sign(dx) * 7, y: 0 } : { x: 0, y: Math.sign(dy) * 7 });
    setTimeout(() => setTilt({ x: 0, y: 0 }), 140);
  }

  return (
    <div className="flex h-16 items-center gap-3.5 rounded-b-3xl rounded-t-xl bg-gradient-to-b from-[#2a2a52] to-[#17172e] px-4" onContextMenu={(e) => e.preventDefault()}>
      <button
        type="button"
        aria-label="Joystick"
        className="relative size-14 touch-none select-none rounded-full outline-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={release}
        onPointerCancel={() => (from.current = null)}
      >
        <span className="absolute inset-2.5 rounded-full bg-[#0c0c18]" />
        <span className="absolute left-[1.1rem] top-2 size-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff8a95,#d0132b)] transition-transform duration-100" style={{ transform: `translate(${tilt.x}px, ${tilt.y}px)` }} />
      </button>
      <button type="button" aria-label="Bouton B" onClick={() => type("b")} className={`${round} ml-4 bg-[#ff4d5e] text-[#4a0710]`}>
        B
      </button>
      <button type="button" aria-label="Bouton A" onClick={() => type("a")} className={`${round} bg-[#ffcc29] text-[#4a3600]`}>
        A
      </button>
      <span aria-hidden className="size-8 rounded-full bg-[#29e0ff] shadow-[0_4px_0_rgba(0,0,0,0.5)]" />
      <span aria-hidden className="ml-auto animate-pulse rounded-md border-2 border-[#ffcc29] px-2 py-0.5 text-center text-sm uppercase leading-none text-[#ffcc29]">
        Insert
        <br />
        coin
      </span>
    </div>
  );
}
