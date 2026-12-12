import type { ArcadeGameId } from "@/modules/arcade/domain/games";

/** One little neon pictogram per game, drawn in the game's colour: it lets the cartridges be told apart at a glance. */
export function GameIcon({ id, color, size = 64 }: { id: ArcadeGameId; color: string; size?: number }) {
  const stroke = { stroke: color, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0" style={{ filter: `drop-shadow(0 0 4px ${color})` }}>
      {id === "beat-your-dindon" && (
        <>
          <path d="M14 8h20a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" {...stroke} />
          <path d="M15 17h18M15 37h18M6 14v8M42 14v8M6 32v8M42 32v8" {...stroke} />
          <circle cx="24" cy="27" r="5" fill={color} />
        </>
      )}
      {id === "antenne" && (
        <>
          <rect x="7" y="14" width="34" height="26" rx="5" {...stroke} />
          <path d="M16 6l8 8 8-8" {...stroke} />
          <path d="M20 21l11 6-11 6z" {...stroke} />
        </>
      )}
      {id === "cube" && (
        <>
          <path d="M24 5l16 8.5v21L24 43 8 34.5v-21z" {...stroke} />
          <path d="M8 13.5L24 22l16-8.5M24 22v21M16 9.3l16 8.4M8 24l16 8.4 16-8.4" {...stroke} strokeWidth={2} opacity="0.7" />
        </>
      )}
      {id === "hopital" && (
        <>
          <rect x="7" y="9" width="34" height="32" rx="6" {...stroke} />
          <path d="M10 26h8l3-8 6 15 3-7h8" {...stroke} />
        </>
      )}
      {id === "shoot" && (
        <>
          <path d="M7 15h9l3-5h10l3 5h9v24H7z" {...stroke} />
          <circle cx="24" cy="26" r="7.5" {...stroke} />
          <circle cx="36" cy="20" r="1.8" fill={color} />
        </>
      )}
      {id === "serpent" && (
        <>
          <path d="M14 8h13v20c2 4 6 5 11 6 4 1 4 4 3 7H27c-3-3-5-3-7 0h-7c2-12 2-22 1-33z" {...stroke} />
          <path d="M8 22c8-5 12 6 20 1s10-7 14-6" {...stroke} />
          <circle cx="42" cy="17" r="2.6" fill={color} />
        </>
      )}
      {id === "demineur" && (
        <>
          <path d="M12 38c0-18 5-26 12-26s12 8 12 26" {...stroke} />
          <path d="M5 40h38" {...stroke} />
          <circle cx="19" cy="23" r="4" {...stroke} strokeWidth={2.2} />
          <circle cx="29" cy="23" r="4" {...stroke} strokeWidth={2.2} />
          <ellipse cx="24" cy="31" rx="4" ry="2.8" fill={color} />
        </>
      )}
      {id === "casse-briques" && (
        <>
          <path d="M5 8h12v7H5zM18 8h12v7H18zM31 8h12v7H31zM11 17h12v7H11zM24 17h12v7H24z" {...stroke} strokeWidth={2.4} />
          <circle cx="30" cy="33" r="3" fill={color} />
          <path d="M14 43h20" {...stroke} strokeWidth={4} />
        </>
      )}
      {id === "glouton" && (
        <>
          <path d="M13 21h22l-3 22H16z" {...stroke} />
          <path d="M20 22l1 20M28 22l-1 20" {...stroke} strokeWidth={2} />
          <circle cx="17" cy="16" r="5" fill={color} />
          <circle cx="25" cy="12" r="5.5" fill={color} />
          <circle cx="32" cy="17" r="5" fill={color} />
        </>
      )}
      {id === "demenagement" && (
        <>
          <path d="M10 5h28v38H10z" {...stroke} />
          <path d="M16 13h16M16 20h16M16 27h9" {...stroke} strokeWidth={2.4} />
          <path d="M18 35l4 4 9-9" {...stroke} />
        </>
      )}
      {id === "2048" && (
        <>
          <rect x="5" y="5" width="38" height="38" rx="8" {...stroke} />
          <text x="24" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="monospace" fill={color}>
            2048
          </text>
        </>
      )}
      {id === "saute-nuages" && (
        <>
          <path d="M12 38a7 7 0 0 1 1-13.9A9 9 0 0 1 30 22a6 6 0 0 1 6 6 5 5 0 0 1-1 10z" {...stroke} />
          <path d="M38 18V6M33 11l5-5 5 5" {...stroke} />
        </>
      )}
      {id === "pigeon" && (
        <>
          <path d="M6 0v14M6 30v18M42 0v8M42 24v24" {...stroke} strokeWidth={5} opacity="0.55" />
          <ellipse cx="24" cy="21" rx="9" ry="8" fill={color} />
          <path d="M16 21c-4 3-7 2-9-1 3-1 6-1 9 1z" fill={color} />
          <circle cx="29" cy="19" r="1.6" fill="#05050b" />
          <path d="M33 21l5 1.5-5 1.5" fill="#ff7a29" stroke="#ff7a29" strokeWidth={1.5} strokeLinejoin="round" />
        </>
      )}
      {id === "buffet" && (
        <>
          <path d="M5 28h38" {...stroke} strokeWidth={3} />
          <circle cx="20" cy="9" r="5" fill={color} />
          <path d="M20 18l1 7" {...stroke} strokeWidth={8} />
          <path d="M17 28l-2 13M22 27h9l-1 12" {...stroke} strokeWidth={4} />
          <path d="M38 8l1.6 3.4 3.8.5-2.8 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.8-2.6 3.8-.5z" fill="#ffd34d" />
        </>
      )}
      {id === "dindon" && (
        <>
          <path d="M8 30c-4-4-4-12 2-16M13 32c-5-2-7-9-3-15M18 33c-4-1-8-6-6-13" {...stroke} strokeWidth={2.4} />
          <ellipse cx="22" cy="31" rx="10" ry="8" fill={color} />
          <path d="M30 26l5-9" {...stroke} strokeWidth={4} />
          <circle cx="36" cy="14" r="4.5" fill={color} />
          <path d="M39 14l5 1-5 2" fill="#ff7a29" stroke="#ff7a29" strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M37 18v4" stroke="#ff4d5e" strokeWidth={3} strokeLinecap="round" />
          <circle cx="37" cy="12.8" r="1" fill="#05050b" />
          <path d="M18 39v6M26 39v6" {...stroke} strokeWidth={2.4} />
        </>
      )}
    </svg>
  );
}
