/** The top of the arena: a stage with its curtains, three spotlights and a string of pennants. */
export function Stage() {
  const flags = Array.from({ length: 13 }, (_, i) => {
    const x = 14 + i * 29;
    const sag = Math.sin((i / 12) * Math.PI) * 14;
    return { x, y: 32 + sag, c: ["#e2543a", "#f0b84a", "#f6ead2"][i % 3]! };
  });
  return (
    <svg viewBox="0 0 378 210" className="block w-full" role="img" aria-label="Une scène : rideaux rouges, projecteurs, fanions">
      <defs>
        <linearGradient id="arena-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="arena-curtain" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a1d1a" />
          <stop offset=".5" stopColor="#b8322a" />
          <stop offset="1" stopColor="#7a1d1a" />
        </linearGradient>
        <radialGradient id="arena-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="378" height="210" fill="#1b1214" />
      {/* the beams */}
      <polygon points="189,0 130,175 248,175" fill="url(#arena-beam)" />
      <polygon points="120,0 60,170 150,172" fill="url(#arena-beam)" opacity=".7" />
      <polygon points="258,0 228,172 320,170" fill="url(#arena-beam)" opacity=".7" />
      {/* the floor and its light */}
      <rect y="172" width="378" height="38" fill="#3a2320" />
      <rect y="172" width="378" height="4" fill="#5a352f" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={i} x1={i * 63} y1="176" x2={i * 63 - 20} y2="210" stroke="#2a1816" strokeWidth="2" />
      ))}
      <ellipse cx="189" cy="180" rx="92" ry="12" fill="url(#arena-floor)" />
      {/* the curtains, drawn in folds */}
      <path d="M0 0 H78 Q64 90 80 172 H0Z" fill="url(#arena-curtain)" />
      <path d="M378 0 H300 Q314 90 298 172 H378Z" fill="url(#arena-curtain)" />
      {[18, 38, 58].map((x) => (
        <g key={x} stroke="#3d0f0d" strokeWidth="2" opacity=".5">
          <line x1={x} y1="0" x2={x - 4} y2="172" />
          <line x1={378 - x} y1="0" x2={378 - x + 4} y2="172" />
        </g>
      ))}
      <rect width="378" height="22" fill="#2a1719" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${i * 31.5} 22 q15.75 14 31.5 0z`} fill="#f0b84a" />
      ))}
      <rect y="18" width="378" height="5" fill="#d99a2b" />
      {/* the pennants */}
      <path d={`M0 30 ${flags.map((f) => `L${f.x} ${f.y}`).join(" ")} L378 30`} fill="none" stroke="#c9a26a" strokeWidth="1.4" />
      {flags.map((f, i) => (
        <polygon key={i} points={`${f.x - 8},${f.y} ${f.x + 8},${f.y} ${f.x},${f.y + 20}`} fill={f.c} />
      ))}
    </svg>
  );
}
