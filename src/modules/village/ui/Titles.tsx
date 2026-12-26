"use client";

import { useEffect, useEffectEvent, useRef } from "react";

const COLORS = ["#ff7a29", "#c04dff", "#ffcc29", "#ff3ec9", "#39ffb0", "#8ec5ff"];
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}
const LASTS_MS = 5200;

/** « LE CLHUB présente / Le village », under fireworks, while the houses come out of the ground. */
export function Titles({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    const end = setTimeout(() => done(), LASTS_MS);
    const el = canvas.current;
    const g = el?.getContext("2d");
    if (!el || !g || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => clearTimeout(end);
    const [w, h] = [(el.width = el.clientWidth), (el.height = el.clientHeight)];
    let sparks: Spark[] = [];
    const burst = () => {
      const [x, y] = [w * (0.15 + Math.random() * 0.7), h * (0.12 + Math.random() * 0.4)];
      const color = COLORS[Math.floor(Math.random() * COLORS.length)]!;
      for (let i = 0; i < 80; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * 5 + 1;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color: Math.random() < 0.2 ? "#fff" : color });
      }
    };
    const timers = Array.from({ length: 7 }, (_, i) => setTimeout(burst, i * 260));
    let raf = 0;
    let last = performance.now();
    const draw = (t: number) => {
      const k = Math.min(3, (t - last) / 16.7); // the same show at 60 and at 120 pictures a second
      last = t;
      g.clearRect(0, 0, w, h);
      sparks = sparks.filter((s) => s.life > 0);
      for (const s of sparks) {
        s.x += s.vx * k;
        s.y += s.vy * k;
        s.vx *= 0.98 ** k;
        s.vy = s.vy * 0.98 ** k + 0.03 * k;
        s.life -= 0.013 * k;
        g.globalAlpha = Math.max(0, s.life);
        g.fillStyle = s.color;
        g.beginPath();
        g.arc(s.x, s.y, 2.8, 0, 7);
        g.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      clearTimeout(end);
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="vg-titles" role="status">
        <p>
          LE CL<b>HUB</b> présente
        </p>
        <h2>Le village</h2>
      </div>
    </>
  );
}
