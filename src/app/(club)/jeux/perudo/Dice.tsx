const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

/** Un dé à face visible. L'as (1) a son point en rouge : c'est le joker. */
export function Die({ value, size = 40, lit = false, dim = false }: { value: number; size?: number; lit?: boolean; dim?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" role="img" aria-label={`dé ${value}`} style={{ opacity: dim ? 0.35 : 1, filter: lit ? "drop-shadow(0 0 5px #f0b84a)" : undefined }}>
      <rect x="1.5" y="1.5" width="27" height="27" rx="6" fill="#f6ead2" stroke={lit ? "#f0b84a" : "#b8a37e"} strokeWidth={lit ? 2.5 : 1.5} />
      {(PIPS[value] ?? []).map(([cx, cy], i) => (
        <circle key={i} cx={7.5 + cx * 7.5} cy={7.5 + cy * 7.5} r={value === 1 ? 3.2 : 2.5} fill={value === 1 ? "#c23a30" : "#2a1719"} />
      ))}
    </svg>
  );
}
