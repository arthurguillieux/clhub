"use client";

import { usePathname } from "next/navigation";
import type { DecorCard } from "./decors";
import { useDecor } from "./DecorProvider";

/** A string of lights, two sets that blink in turn. `id` keeps two garlands on one page apart. */
export function Garland({ decor, id, className = "" }: { decor: DecorCard; id: string; className?: string }) {
  const [a, b, c, d] = decor.bulbs;
  const bulb = (x: number, y: number, color: string) => (
    <g key={x}>
      <rect x={x - 1.5} y={y - 6} width="3" height="4" fill={decor.wire} />
      <ellipse cx={x} cy={y} rx="3.4" ry="4.6" fill={color} />
      <ellipse cx={x - 1} cy={y - 1.4} rx="1" ry="1.5" fill="#fff" opacity=".75" />
    </g>
  );
  const pumpkin = (
    <g>
      <path d="M40 13.5 q1 -3 3 -3" stroke="#6b8f3a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse cx="36.6" cy="19.5" rx="4" ry="5" fill="#e0761c" />
      <ellipse cx="43.4" cy="19.5" rx="4" ry="5" fill="#e0761c" />
      <ellipse cx="40" cy="19.5" rx="4" ry="5.6" fill={c} />
      <path d="M36.4 18.6 l1.6 -2 l1.2 2z M40.8 18.6 l1.2 -2 l1.6 2z M36.6 21 q3.4 3 6.8 0 l-1.2 1.6 q-2.2 1.2 -4.4 0z" fill="#3a1a05" />
    </g>
  );
  const box = { width: 80, height: 30, patternUnits: "userSpaceOnUse" } as const;
  return (
    <svg aria-hidden data-garland="" className={`pointer-events-none h-[30px] w-full print:hidden ${className}`}>
      <defs>
        <pattern id={`${id}-w`} {...box}>
          <path d="M0 4 Q40 26 80 4" fill="none" stroke={decor.wire} strokeWidth="1.6" />
        </pattern>
        <pattern id={`${id}-a`} {...box}>
          {bulb(20, 17, a)}
          {bulb(60, 17, b)}
        </pattern>
        <pattern id={`${id}-b`} {...box}>
          {decor.pumpkins ? pumpkin : bulb(40, 20, c)}
          {bulb(0, 9, d)}
          {bulb(80, 9, d)}
        </pattern>
      </defs>
      <rect width="100%" height="30" fill={`url(#${id}-w)`} />
      <rect className="decor-bulbs-a" width="100%" height="30" fill={`url(#${id}-a)`} />
      <rect className="decor-bulbs-b" width="100%" height="30" fill={`url(#${id}-b)`} />
    </svg>
  );
}

const BITS = Array.from({ length: 30 }, (_, i) => ({ key: i, left: (i * 41 + 7) % 100, size: 3 + ((i * 5) % 5), dur: 13 + ((i * 7) % 11), delay: -((i * 29) % 19), sway: ((i % 5) - 2) * 16 }));

/** Snow or dead leaves, small and slow, behind everything: it never gets in the way. Fills its box. */
export function Falling({ decor }: { decor: DecorCard }) {
  const leaves = decor.falling === "leaves";
  return (
    <>
      {(leaves ? BITS.slice(0, 16) : BITS).map((f) => (
        <span
          key={f.key}
          className={`decor-bit absolute block ${leaves ? "decor-leaf" : "rounded-full"}`}
          style={{ left: `${f.left}%`, top: "-14px", width: leaves ? f.size + 5 : f.size, height: leaves ? f.size + 5 : f.size, background: decor.fallColors[f.key % decor.fallColors.length], ["--d" as string]: `${f.dur}s`, ["--dl" as string]: `${f.delay}s`, ["--sw" as string]: `${f.sway}px` }}
        />
      ))}
    </>
  );
}

/** Over the club's pages: the garland under the header, the snow behind the page. The games keep their whole screen: no garland there. */
export function ClubOrnaments() {
  const { decor } = useDecor();
  const path = usePathname();
  if (!decor) return null;
  const game = path.startsWith("/jeux/");
  return (
    <>
      {!game && <Garland decor={decor} id="club-gl" className="-mb-3 block" />}
      {!path.startsWith("/jeux/salon") && (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-60 print:hidden">
          <Falling decor={decor} />
        </div>
      )}
    </>
  );
}

/** On the logo's last letter: Father Christmas's hat, or a witch's. */
export function LogoHat() {
  const { decor } = useDecor();
  if (!decor) return null;
  return (
    <svg aria-hidden viewBox="0 0 24 20" className="pointer-events-none absolute top-[5px] right-0 h-[14px] w-[17px] rotate-[18deg] print:hidden">
      {decor.id === "noel" ? (
        <>
          <path d="M4 15 Q7 2 20 5 Q17 8 19 15Z" fill="#e0303d" />
          <rect x="2" y="13.5" width="19" height="4.6" rx="2.3" fill="#fff" stroke="#b9c4cf" strokeWidth=".8" />
          <circle cx="20.4" cy="5.4" r="2.6" fill="#fff" stroke="#b9c4cf" strokeWidth=".8" />
        </>
      ) : (
        <>
          <path d="M7 14 L13 1 L17 14Z" fill="#7a45b8" />
          <path d="M7.6 12 L16.4 12 L17 14.4 L6.6 14.4Z" fill="#f08a24" />
          <ellipse cx="12" cy="15.4" rx="10.5" ry="2.6" fill="#7a45b8" />
        </>
      )}
    </svg>
  );
}

/** « Paramètres › Apparence »: the décors on this device, on or off. */
export function DecorSwitch() {
  const { club, decor, setOff } = useDecor();
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3">
      <input type="checkbox" checked={decor !== null} disabled={!club} onChange={(e) => setOff(!e.target.checked)} className="mt-0.5 h-5 w-5 accent-primary" />
      <span>
        <span className="block text-sm font-semibold text-ink">Les décors de saison</span>
        <span className="block text-xs text-muted">{club ? `En ce moment : ${club.name} ${club.emoji}. Décoche pour garder le CLHUB de toujours sur cet appareil.` : "Aucun décor en ce moment."}</span>
      </span>
    </label>
  );
}
