import { kindOf } from "@/modules/nouvel-an/domain/dish";
import type { CSSProperties, ReactNode } from "react";
import { Button } from "@/core/ui/components/Button";
import { momentRank } from "@/modules/nouvel-an/domain/template";

/** The party's looks (13/12/2026): colours and icons that say which day, which moment, which dish. */

export const tone = (colour: string) => ({ "--c": colour }) as CSSProperties;

const DAY_TONES = ["var(--cat-menage)", "var(--accent)", "var(--cat-jardinage)", "var(--cat-bricolage)", "var(--cat-jeux)"];
export const dayTone = (index: number) => DAY_TONES[((index % DAY_TONES.length) + DAY_TONES.length) % DAY_TONES.length]!;

// In the order of `momentRank`: breakfast, brunch, lunch, afternoon, apéritif, dinner, evening.
const MOMENT_LOOKS = [
  ["🥐", "var(--cat-jeux)"],
  ["🥞", "var(--cat-bricolage)"],
  ["🥪", "var(--cat-bricolage)"],
  ["🍪", "var(--accent)"],
  ["🍹", "var(--accent)"],
  ["🌙", "var(--cat-festif)"],
  ["🎉", "var(--cat-festif)"],
] as const;

export function momentLook(label: string): { icon: string; colour: string } {
  const look = MOMENT_LOOKS[momentRank(label) ?? -1];
  return look ? { icon: look[0], colour: look[1] } : { icon: "🍽️", colour: "var(--primary)" };
}

const DISH_ICONS: Record<string, string> = { Apéro: "🫒", Entrée: "🥗", Plat: "🍲", Accompagnement: "🥔", Fromage: "🧀", Dessert: "🍰" };
export const dishIcon = (d: { kind: string; category: string }) => DISH_ICONS[d.category] ?? kindOf(d.kind)?.icon ?? "🎁";

/** A person's round badge: their initials, always in the same colour. */
export function Avatar({ name, label }: { name: string; label?: string }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const initials = name.trim().split(/[\s-]+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span aria-hidden="true" className="fete-ava" style={tone(dayTone(hash))} data-letters={label ?? initials} />
  );
}

const DATE = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric" });
/** The date as a coloured tear-off leaf; `off`: only its outline. */
export function DateBadge({ day, off = false }: { day: string; off?: boolean }) {
  const [weekday, number] = DATE.format(new Date(`${day}T12:00:00Z`)).split(" ");
  return (
    <span aria-hidden="true" className={`fete-date ${off ? "is-off" : ""}`}>
      <span className="text-[0.7rem] uppercase">{weekday?.replace(".", "")}</span>
      <span className="text-xl">{number}</span>
    </span>
  );
}

/** A coloured block whose header folds it. */
export function Block({ colour, lead, title, sub, open, onFlip, children }: { colour: string; lead: ReactNode; title: string; sub?: string; open: boolean; onFlip: () => void; children: ReactNode }) {
  return (
    <section className="fete-block" style={tone(colour)}>
      <button type="button" aria-expanded={open} onClick={onFlip} className="fete-head">
        {lead}
        <span className="min-w-0">
          <span className="block text-base font-extrabold text-ink first-letter:uppercase">{title}</span>
          {sub && <span className="block text-xs text-muted">{sub}</span>}
        </span>
        <span aria-hidden="true" className="ml-auto text-xl text-muted">
          {open ? "▾" : "▸"}
        </span>
      </button>
      {open && <div className="flex flex-col gap-4 px-3 pt-2 pb-4">{children}</div>}
    </section>
  );
}

/** « J-18 », from today's date in Paris to the party's first day. */
export function countdown(days: string[], now = new Date()): string | null {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now);
  const [first, last] = [days[0], days.at(-1)];
  if (!first || !last || today > last) return null;
  if (today >= first) return "Jour J 🎉";
  return `J-${Math.round((Date.parse(first) - Date.parse(today)) / 86_400_000)}`;
}

const BURSTS: { x: number; y: number; r: number; rays: number; colour: string }[] = [
  { x: 70, y: 42, r: 32, rays: 12, colour: "var(--cat-menage)" },
  { x: 212, y: 50, r: 24, rays: 12, colour: "var(--accent)" },
  { x: 338, y: 46, r: 38, rays: 16, colour: "var(--cat-jeux)" },
];
const CONFETTI: [x: number, y: number, turn: number, colour: string][] = [
  [150, 26, 20, "var(--primary)"],
  [178, 70, 50, "var(--accent)"],
  [22, 80, 10, "var(--cat-menage)"],
  [250, 86, 70, "var(--cat-jeux)"],
  [395, 84, 35, "var(--primary)"],
  [120, 74, 65, "var(--cat-jeux)"],
  [300, 16, 15, "var(--cat-menage)"],
  [212, 14, 40, "var(--cat-bricolage)"],
];

/** The head of the party's pages: its name, how long to wait, and fireworks. */
export function Banner({ title, days }: { title: string; days: string[] }) {
  const left = countdown(days);
  return (
    <header className="fete-banner">
      <svg viewBox="0 0 420 150" aria-hidden="true">
        {BURSTS.map((b, n) => (
          <g key={b.x} className="fete-burst" style={{ stroke: b.colour, fill: b.colour, animationDelay: `${n * 0.8}s` }}>
            {Array.from({ length: b.rays }, (_, k) => {
              const angle = (2 * Math.PI * k) / b.rays;
              const far = k % 2 ? b.r * 0.72 : b.r;
              const at = (d: number) => [(b.x + d * Math.cos(angle)).toFixed(1), (b.y + d * Math.sin(angle)).toFixed(1)];
              const [tipX, tipY] = at(far);
              return (
                <g key={k}>
                  <path d={`M${at(far * 0.35).join(" ")}L${at(far * 0.8).join(" ")}`} />
                  <circle cx={tipX} cy={tipY} r="1.6" stroke="none" />
                </g>
              );
            })}
          </g>
        ))}
        {CONFETTI.map(([x, y, turn, colour]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="1.5" transform={`rotate(${turn} ${x} ${y})`} style={{ fill: colour }} />
        ))}
      </svg>
      <h1>{title}</h1>
      {left && <p>{left}</p>}
    </header>
  );
}

/** A small answer for the few it concerns (« Je viens pas », « Je ramène rien »), lit when it is theirs. */
export function Quick({ icon, on, disabled, onClick, children }: { icon: string; on: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className="fete-quick">
      <span aria-hidden="true">{icon}</span>
      {children}
    </button>
  );
}

/** A small window over the page (from the bottom on a phone). */
export function Window({ title, icon, onClose, children }: { title: string; icon: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border-t-4 border-(--c) bg-surface p-4 pb-8 sm:rounded-[28px]">
        <div className="mb-3 flex items-center gap-2.5">
          <span aria-hidden="true" className="fete-icon">
            {icon}
          </span>
          <p className="min-w-0 flex-1 text-lg font-extrabold text-ink">{title}</p>
          <Button type="button" variant="ghost" autoFocus onClick={onClose}>
            Fermer
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
