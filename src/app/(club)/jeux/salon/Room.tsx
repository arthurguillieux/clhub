"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { NOEL_VARS, P } from "./palette";

const KEY = "clhub:salon:noel";
const listeners = new Set<() => void>();

/** « none »: out of season (no décor, no button). Otherwise the décor is on, unless this device switched it off. From 1 December to 6 January. */
function read(): "none" | "on" | "off" {
  const d = new Date();
  const season = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
  if (!season) return "none";
  try {
    return localStorage.getItem(KEY) === "off" ? "off" : "on";
  } catch {
    return "on";
  }
}

function subscribe(f: () => void) {
  listeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", f);
  };
}

function setNoel(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: the choice lasts until the page is left */
  }
  listeners.forEach((l) => l());
}

const CSS = `
[data-salon-room][data-noel="off"] .noel-only{display:none}
@keyframes salon-snow{0%{top:-12px;transform:translateX(0)}50%{transform:translateX(var(--sw))}100%{top:102%;transform:translateX(0)}}
@keyframes salon-twinkle{0%,100%{opacity:1}50%{opacity:.35}}
.salon-flake{animation:salon-snow var(--d) linear var(--dl) infinite}
.salon-bulbs-a{animation:salon-twinkle 2.4s ease-in-out infinite}
.salon-bulbs-b{animation:salon-twinkle 2.4s ease-in-out 1.2s infinite}
@media (prefers-reduced-motion: reduce){.salon-flake{display:none}.salon-bulbs-a,.salon-bulbs-b{animation:none}}
`;

/** The snow: small, slow and behind everything, so that it never gets in the way of a game. */
const FLAKES = Array.from({ length: 30 }, (_, i) => ({
  key: i,
  left: (i * 41 + 7) % 100,
  size: 3 + ((i * 5) % 5),
  dur: 11 + ((i * 7) % 9),
  delay: -((i * 29) % 17),
  sway: ((i % 5) - 2) * 14,
}));

/** A string of lights along the top edge, two sets that blink in turn. */
function Garland() {
  const bulb = (x: number, y: number, c: string) => (
    <g key={`${x}-${c}`}>
      <rect x={x - 1.5} y={y - 6} width="3" height="4" fill="#2f4a3a" />
      <ellipse cx={x} cy={y} rx="3.4" ry="4.6" fill={c} />
      <ellipse cx={x - 1} cy={y - 1.4} rx="1" ry="1.5" fill="#fff" opacity=".75" />
    </g>
  );
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[30px] w-full">
      <defs>
        <pattern id="salon-gl-wire" width="80" height="30" patternUnits="userSpaceOnUse">
          <path d="M0 4 Q40 26 80 4" fill="none" stroke="#2f4a3a" strokeWidth="1.6" />
        </pattern>
        <pattern id="salon-gl-a" width="80" height="30" patternUnits="userSpaceOnUse">
          {bulb(20, 17, "#c62f3b")}
          {bulb(60, 17, "#e8b33a")}
        </pattern>
        <pattern id="salon-gl-b" width="80" height="30" patternUnits="userSpaceOnUse">
          {bulb(40, 20, "#4f9a6a")}
          {bulb(0, 9, "#7fb5da")}
          {bulb(80, 9, "#7fb5da")}
        </pattern>
      </defs>
      <rect width="100%" height="30" fill="url(#salon-gl-wire)" />
      <rect className="salon-bulbs-a" width="100%" height="30" fill="url(#salon-gl-a)" />
      <rect className="salon-bulbs-b" width="100%" height="30" fill="url(#salon-gl-b)" />
    </svg>
  );
}

/**
 * The Salon: a calm place of its own beside the arcade. Pastel whatever the club's theme, so every colour in it is
 * fixed here and the club's dark mode does not reach in. From 1 December to 6 January it dresses for Christmas
 * (fir, cranberry, gold; lights and snow), and a button puts it back to its pastels.
 */
export function Room({ back, children, size = "md" }: { back: { href: string; label: string }; children: ReactNode; size?: "sm" | "md" | "lg" | "table" }) {
  const mode = useSyncExternalStore(subscribe, read, () => "none" as const);
  const noel = mode === "on";
  return (
    <Container size={size}>
      <style>{CSS}</style>
      <div className="-mt-6 flex items-center justify-between gap-2 sm:mt-0">
        <Link href={back.href} className="inline-block py-1 text-sm font-medium text-muted hover:text-ink">
          ← {back.label}
        </Link>
        {mode !== "none" && (
          <button
            type="button"
            onClick={() => setNoel(!noel)}
            className="min-h-10 rounded-full border px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            style={noel ? { background: "#e4efe3", borderColor: "#5f8f6e", color: "#1f4d37" } : { borderColor: "var(--color-line, #d8d8e0)", color: "inherit" }}
          >
            {noel ? "❄️ Retirer le décor" : "🎄 Remettre le décor"}
          </button>
        )}
      </div>
      <div
        data-salon-room=""
        data-noel={noel ? "on" : "off"}
        className="relative mt-1 overflow-hidden rounded-[2rem] border p-4 pb-6 sm:p-6"
        style={{
          background: `linear-gradient(180deg, ${noel ? "#f1e3d1" : "#f3ecd8"} 0%, ${P.cream} 34%, ${P.cream} 100%)`,
          borderColor: P.sage,
          color: P.ink,
          colorScheme: "light",
          ...(noel ? NOEL_VARS : null),
        }}
      >
        {noel && (
          <>
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {FLAKES.map((f) => (
                <span
                  key={f.key}
                  className="salon-flake absolute block rounded-full"
                  style={{ left: `${f.left}%`, top: "-12px", width: f.size, height: f.size, background: "#bcd6e8", opacity: 0.75, ["--d" as string]: `${f.dur}s`, ["--dl" as string]: `${f.delay}s`, ["--sw" as string]: `${f.sway}px` }}
                />
              ))}
            </div>
            <Garland />
          </>
        )}
        <div className="relative">{children}</div>
      </div>
    </Container>
  );
}
