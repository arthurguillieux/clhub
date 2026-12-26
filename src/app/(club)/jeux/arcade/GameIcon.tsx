import type { ArcadeGameId } from "@/modules/arcade/domain/games";
import { LOGOS } from "@/modules/arcade/domain/logos";

/** One little neon pictogram per game, drawn in the game's colour: it lets the cartridges be told apart at a glance. */
export function GameIcon({ id, color, size = 64 }: { id: ArcadeGameId; color: string; size?: number }) {
  const { shapes, text } = LOGOS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0" style={{ filter: `drop-shadow(0 0 4px ${color})` }}>
      {shapes.map((s) => (
        <path key={s.d} d={s.d} fill={s.fill ? (s.color ?? color) : "none"} stroke={s.w === 0 ? "none" : (s.color ?? color)} strokeWidth={s.w ?? 3} strokeLinecap="round" strokeLinejoin="round" opacity={s.opacity} />
      ))}
      {text && (
        <text x="24" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="monospace" fill={color}>
          {text}
        </text>
      )}
    </svg>
  );
}
