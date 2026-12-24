import { P } from "./palette";

/** A big smooth leaf, rooted at (0,0) and growing up. */
export function Leaf({ x, y, s = 1, rot = 0, tone = P.sage }: { x: number; y: number; s?: number; rot?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0 C-16 -22 -12 -56 0 -74 C12 -56 16 -22 0 0Z" fill={tone} />
      <path d="M0 0 L0 -66" stroke={P.cream} strokeWidth="2" strokeLinecap="round" opacity=".7" />
    </g>
  );
}

/** A monstera leaf, with its slits. */
export function Monstera({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0 C-34 -10 -46 -52 -20 -78 C-6 -92 20 -90 34 -72 C52 -48 36 -10 0 0Z" fill={P.sageD} />
      <path d="M0 0 L0 -70" stroke={P.cream} strokeWidth="2.5" strokeLinecap="round" opacity=".7" />
      <path d="M0 -20 L-18 -34 M0 -34 L20 -48 M0 -48 L-14 -62" stroke={P.cream} strokeWidth="2" strokeLinecap="round" opacity=".6" />
      <ellipse cx="-16" cy="-44" rx="4" ry="7" fill={P.cream} transform="rotate(-30 -16 -44)" />
      <ellipse cx="17" cy="-60" rx="4" ry="7" fill={P.cream} transform="rotate(25 17 -60)" />
    </g>
  );
}

/** A pot whose rim sits at (x, y). */
export function Pot({ x, y, w = 56, tone = P.peach }: { x: number; y: number; w?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-w / 2} 0 L${w / 2} 0 L${w / 2 - 7} 44 Q${w / 2 - 8} 50 ${w / 2 - 16} 50 L${-w / 2 + 16} 50 Q${-w / 2 + 8} 50 ${-w / 2 + 7} 44Z`} fill={tone} />
      <rect x={-w / 2 - 3} y="-8" width={w + 6} height="14" rx="6" fill={tone} />
      <rect x={-w / 2 - 3} y="-8" width={w + 6} height="5" rx="2.5" fill="#fff" opacity=".35" />
    </g>
  );
}

/** A potted plant: a few leaves over a pot. `kind` picks the leaves. */
export function Plant({ x, y, w = 48, pot = P.peach, kind = "fern", s = 1 }: { x: number; y: number; w?: number; pot?: string; kind?: "fern" | "monstera" | "grass"; s?: number }) {
  return (
    <g>
      {kind === "monstera" ? (
        <>
          <Monstera x={x} y={y} s={0.9 * s} rot={-14} />
          <Leaf x={x} y={y} s={0.9 * s} rot={20} />
        </>
      ) : kind === "grass" ? (
        <>
          <Leaf x={x} y={y} s={0.9 * s} rot={-34} />
          <Leaf x={x} y={y} s={1.1 * s} rot={-8} tone={P.sageD} />
          <Leaf x={x} y={y} s={1 * s} rot={20} />
          <Leaf x={x} y={y} s={0.8 * s} rot={42} tone={P.sageD} />
        </>
      ) : (
        <>
          <Leaf x={x} y={y} s={1.1 * s} rot={-28} />
          <Leaf x={x} y={y} s={1.2 * s} rot={0} tone={P.sageD} />
          <Leaf x={x} y={y} s={1.05 * s} rot={30} />
        </>
      )}
      <Pot x={x} y={y} w={w} tone={pot} />
    </g>
  );
}

/** A hanging plant: a pot on a string, with trailing vines. Hangs from the top of its box. */
export function Hanging({ x, drop = 30 }: { x: number; drop?: number }) {
  const vines = [-22, -12, 0, 12, 24];
  return (
    <g>
      <line x1={x} y1="0" x2={x} y2={drop} stroke={P.wood} strokeWidth="2" />
      <path d={`M${x - 24} ${drop} h48 l-6 24 q-2 6 -8 6 h-20 q-6 0 -8 -6z`} fill={P.blush} />
      {vines.map((d, i) => (
        <g key={d}>
          <path d={`M${x + d / 2} ${drop + 2} q${d} ${46 + i * 14} ${d * 0.6} ${70 + i * 18}`} stroke={P.sageD} strokeWidth="3" fill="none" strokeLinecap="round" />
          {[0.4, 0.75].map((t) => (
            <ellipse key={t} cx={x + d * (0.45 + t * 0.35)} cy={drop + 20 + t * (50 + i * 14)} rx="7" ry="4" fill={i % 2 ? P.sage : P.sageD} transform={`rotate(${d} ${x + d * 0.6} ${drop + 40})`} />
          ))}
        </g>
      ))}
    </g>
  );
}

/** A ball of wool, with a loose end. */
export function WoolBall({ size = 64, body = P.blush, deep = P.blushD }: { size?: number; body?: string; deep?: string }) {
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden>
      <circle r="28" fill={body} />
      <g fill="none" stroke={deep} strokeWidth="3" strokeLinecap="round" opacity=".85">
        <path d="M-22 -8 C-6 -24 14 -22 24 -6" />
        <path d="M-26 4 C-8 -14 16 -12 27 8" />
        <path d="M-20 16 C-4 0 14 2 22 18" />
        <path d="M-8 -26 C-18 -6 -14 14 2 26" />
      </g>
      <path d="M16 18 q18 4 22 -8" fill="none" stroke={deep} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** A tiny pastel cube, for the Rubik's card. */
export function MiniCube({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden>
      <g stroke={P.paper} strokeWidth="1.5" strokeLinejoin="round">
        <polygon points="0,-28 26,-14 0,0 -26,-14" fill={P.butter} />
        <polygon points="-26,-14 0,0 0,28 -26,14" fill={P.sky} />
        <polygon points="26,-14 0,0 0,28 26,14" fill={P.blush} />
      </g>
      <g stroke={P.paper} strokeWidth="1.5" opacity=".9">
        <path d="M-8.7,-23.3 L17.3,-9.3 M-17.3,-18.7 L8.7,-4.7 M-8.7,-9.3 L-8.7,-23.3" />
        <path d="M-8.7,-4.7 L-8.7,23.3 M-17.3,-9.3 L-17.3,18.7" />
        <path d="M8.7,-4.7 L8.7,23.3 M17.3,-9.3 L17.3,18.7" />
      </g>
    </svg>
  );
}

/** A mouse peeking out of a door, for the mouse game's card. */
export function MiniMouse({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden>
      <rect x="-28" y="-22" width="56" height="44" rx="10" fill={P.peach} />
      <rect x="10" y="-14" width="16" height="28" rx="8" fill="#c58f55" stroke={P.paper} strokeWidth="2.5" />
      <ellipse cx="-4" cy="6" rx="15" ry="10" fill="#e6e0d6" stroke="#b7ae9f" strokeWidth="2" />
      <circle cx="6" cy="0" r="7" fill="#e6e0d6" stroke="#b7ae9f" strokeWidth="2" />
      <circle cx="3" cy="-6" r="4.5" fill={P.blush} stroke="#b7ae9f" strokeWidth="1.5" />
      <circle cx="9" cy="-7" r="4.5" fill={P.blush} stroke="#b7ae9f" strokeWidth="1.5" />
      <circle cx="8.5" cy="-1" r="1.2" fill={P.ink} />
      <path d="M-18 8 C-26 8 -27 18 -20 17" fill="none" stroke="#e7b9b2" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Three little flasks of liquid, for the flasks game's card. */
export function MiniFlasks({ size = 64 }: { size?: number }) {
  const flask = (x: number, layers: string[]) => (
    <g transform={`translate(${x} 0)`}>
      <rect x="-7" y="-24" width="14" height="52" rx="7" fill="#f4f8fa" stroke="#9dbad0" strokeWidth="2" />
      {layers.map((c, i) => (
        <rect key={i} x="-5" y={22 - (i + 1) * 10 + 1} width="10" height="9" rx={i === 0 ? 4 : 1} fill={c} />
      ))}
      <rect x="-9" y="-27" width="18" height="5" rx="2.5" fill="#e9f1f5" stroke="#9dbad0" strokeWidth="1.5" />
    </g>
  );
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden>
      {flask(-19, [P.blush, P.butter, P.blush])}
      {flask(0, [P.sky, P.sage, P.lilac, P.sky])}
      {flask(19, [P.sage, P.peach])}
      <rect x="-30" y="27" width="60" height="4" rx="2" fill={P.wood} />
    </svg>
  );
}

/** Two playing cards fanned, for the solitaire's card. */
export function MiniCards({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden>
      <rect x="-28" y="-22" width="56" height="44" rx="10" fill={P.sage} />
      <g transform="rotate(-14 -6 10)">
        <rect x="-22" y="-24" width="30" height="42" rx="4" fill={P.paper} stroke="#dccfb4" strokeWidth="1.5" />
        <text x="-18" y="-12" fontSize="10" fontWeight="700" fill="#b5544c">R♥</text>
      </g>
      <g transform="rotate(10 8 10)">
        <rect x="-4" y="-22" width="30" height="42" rx="4" fill={P.paper} stroke="#dccfb4" strokeWidth="1.5" />
        <text x="0" y="-10" fontSize="10" fontWeight="700" fill={P.ink}>A♠</text>
        <text x="4" y="12" fontSize="16" fill={P.ink} opacity=".35">♠</text>
      </g>
    </svg>
  );
}

/** A little 3×3 grid with a few digits, for the sudoku's card. */
export function MiniSudoku({ size = 64 }: { size?: number }) {
  const digits: Record<number, string> = { 0: "5", 2: "3", 4: "8", 6: "1", 8: "9" };
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden>
      <rect x="-28" y="-22" width="56" height="44" rx="10" fill={P.lilac} />
      <rect x="-20" y="-20" width="40" height="40" rx="4" fill={P.paper} stroke={P.ink} strokeWidth="2" />
      <path d="M-6.7 -20V20M6.7 -20V20M-20 -6.7H20M-20 6.7H20" stroke={P.lilacD} strokeWidth="1.2" />
      {Array.from({ length: 9 }, (_, i) => digits[i] ? <text key={i} x={-13.3 + (i % 3) * 13.3} y={-9.5 + Math.floor(i / 3) * 13.3} textAnchor="middle" fontSize="11" fontWeight="700" fill={i === 4 ? "#3f6a8a" : P.ink}>{digits[i]}</text> : null)}
    </svg>
  );
}
