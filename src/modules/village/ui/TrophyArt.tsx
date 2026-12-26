import { useId } from "react";
import { inMetal, logoOf } from "@/modules/arcade/domain/logos";
import type { Trophy } from "../types";

/** Light, middle, dark: gold, silver, bronze. */
const METALS = [
  ["#fff0b0", "#f5bd2e", "#8a5a08"],
  ["#ffffff", "#bcc7d8", "#5d6779"],
  ["#f8c79c", "#c5763c", "#6e3813"],
] as const;
const SHIELD = "M4 5H44V24Q44 40 24 46Q4 40 4 24Z";

/** A trophy on its foot, as the shelf of the house shows it: a game's logo in metal, or a badge as a shield. */
export function TrophyArt({ trophy, className }: { trophy: Trophy; className?: string }) {
  const shine = `m${useId()}`;
  const [light, middle, dark] = METALS[(trophy.rank ?? 1) - 1]!;
  const tones = { bright: `url(#${shine})`, deep: dark };
  const logo = trophy.rank ? logoOf(trophy.game ?? "") : undefined;
  return (
    <svg viewBox="-4 -2 58 68" aria-hidden className={className}>
      <defs>
        <linearGradient id={shine} gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="36" y2="48">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={middle} />
          <stop offset="1" stopColor={light} stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path d="M12 54h24l4 10H8z" fill="#2b2430" />
      <path d="M17 57h14v4H17z" fill={middle} />
      <g strokeLinecap="round" strokeLinejoin="round">
        {logo ? (
          <>
            {/* Its thickness, then its face. */}
            <g transform="translate(2.2 2.2)" fill={dark} stroke={dark}>
              {logo.shapes.map((s) => (
                <path key={s.d} d={s.d} fill={inMetal(s).fill ? dark : "none"} strokeWidth={(s.w ?? 3) + 0.8} />
              ))}
            </g>
            {logo.shapes.map((s) => {
              const { fill, line } = inMetal(s);
              return <path key={s.d} d={s.d} fill={fill ? tones[fill] : "none"} stroke={line ? tones[line] : "none"} strokeWidth={(s.w ?? 3) + 0.8} />;
            })}
            {logo.text && (
              <text x="24" y="30" textAnchor="middle" fontSize="15" fontWeight="800" fontFamily="monospace" fill={tones.bright}>
                {logo.text}
              </text>
            )}
          </>
        ) : (
          <>
            <path d={SHIELD} transform="translate(2 2)" fill="#1b2140" />
            <path d={SHIELD} fill="#34406f" stroke={tones.bright} strokeWidth="3.5" />
            <text x="24" y="31" textAnchor="middle" fontSize="22">
              {trophy.icon}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
