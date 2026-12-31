import { CLUB_SECTIONS, POLES, type PoleId, type SectionId } from "@/core/ui/sections";

const GIFT = (
  <>
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
  </>
);
const CUTLERY = (
  <>
    <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
    <path d="M7 2v20" />
    <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
  </>
);
const CALENDAR = (
  <>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </>
);
const DICE = (
  <>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <circle cx="8.5" cy="8.5" r="1.2" />
    <circle cx="15.5" cy="15.5" r="1.2" />
    <circle cx="15.5" cy="8.5" r="1.2" />
    <circle cx="8.5" cy="15.5" r="1.2" />
  </>
);

/** Stroke icons for the poles, the modules and the shell: drawn in currentColor. */
const PATHS: Record<SectionId | PoleId | "membres" | "tout" | "accueil" | "loups" | "killer" | "points" | "degats" | "des" | "buzzer" | "duel" | "plouf", React.ReactNode> = {
  partager: (
    <>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>
  ),
  retrouver: CALENDAR,
  jouer: DICE,
  celebrer: GIFT,
  pretotheque: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  dons: (
    <>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </>
  ),
  recos: (
    <>
      <path d="m16 6 4 14" />
      <path d="M12 6v14" />
      <path d="M8 8v12" />
      <path d="M4 4v16" />
    </>
  ),
  bibliotheque: (
    <>
      <rect x="3" y="4" width="4" height="16" rx="1" />
      <rect x="9" y="6" width="4" height="14" rx="1" />
      <path d="m15.4 7.2 3.8-1 2.9 12.8-3.8 1z" />
    </>
  ),
  repas: CUTLERY,
  recettes: <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />,
  agenda: CALENDAR,
  caisse: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  jeux: DICE,
  santa: GIFT,
  lettre: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 5L2 7" />
    </>
  ),
  anniversaire: (
    <>
      <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
      <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
      <path d="M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01" />
    </>
  ),
  nouvelan: (
    <>
      <path d="M8 22h8M12 15v7M5 3h14l-1.5 8a5.5 5.5 0 0 1-11 0z" />
      <path d="M6 7h12" />
    </>
  ),
  membres: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  tout: (
    <>
      <circle cx="5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
    </>
  ),
  accueil: <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  // The games and the evening's tools (Jouer), drawn like the modules rather than as emoji.
  loups: (
    <>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      <path d="M17 4h.01M20 7h.01" />
    </>
  ),
  killer: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
    </>
  ),
  points: <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />,
  degats: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  // a water balloon, and what it splashes
  plouf: (
    <>
      <path d="M12 5.5c-3.6 0-6 2.7-6 6s2.6 6 6 6 6-2.7 6-6-2.4-6-6-6Z" />
      <path d="m10.6 3 1.4 2.5L13.4 3Z" />
      <path d="M9 11.5a3 3 0 0 1 2.4-2.9" />
      <path d="M4 20.5h1.5M9 21.5h1.5M14 21.5h1.5M18.5 20.5H20" />
    </>
  ),
  duel: (
    <>
      <path d="M4 4l13 13" />
      <path d="M20 4 7 17" />
      <path d="m14.5 19.5 3-3" />
      <path d="m9.5 19.5-3-3" />
    </>
  ),
  des: DICE,
  buzzer: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
};

export type GlyphName = keyof typeof PATHS;

export function Glyph({ name, size = 24, className }: { name: keyof typeof PATHS; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {PATHS[name]}
    </svg>
  );
}

/** A pole's or a module's tile: its colour, its icon. The same everywhere, so it's recognised at a glance. */
export function SectionTile({ id, size = 48 }: { id: SectionId | PoleId; size?: number }) {
  const s = POLES.find((p) => p.id === id) ?? CLUB_SECTIONS.find((m) => m.id === id)!;
  return (
    <span className="grid shrink-0 place-items-center" style={{ width: size, height: size, borderRadius: Math.round(size * 0.31), background: s.color, color: s.ink }} aria-hidden="true">
      <Glyph name={id} size={Math.round(size * 0.5)} />
    </span>
  );
}
