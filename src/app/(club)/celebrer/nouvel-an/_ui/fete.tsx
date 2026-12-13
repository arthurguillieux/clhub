import type { CSSProperties, ReactNode } from "react";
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

const DISH_ICONS: Record<string, string> = { Apéro: "🫒", Entrée: "🥗", Plat: "🍲", Accompagnement: "🥔", Fromage: "🧀", Dessert: "🍰", Boisson: "🍾" };
export const dishIcon = (category: string) => DISH_ICONS[category] ?? "🍴";

/** A person's round badge: their initials, always in the same colour. */
export function Avatar({ name, label }: { name: string; label?: string }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const initials = name.trim().split(/[\s-]+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span aria-hidden="true" className="fete-ava" style={tone(dayTone(hash))}>
      {label ?? initials}
    </span>
  );
}

const DATE = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric" });
/** The date as a coloured tear-off leaf. */
export function DateBadge({ day }: { day: string }) {
  const [weekday, number] = DATE.format(new Date(`${day}T12:00:00Z`)).split(" ");
  return (
    <span aria-hidden="true" className="fete-date">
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

const CONFETTI: [left: number, top: number, colour: string][] = [
  [72, 12, "var(--cat-jeux)"],
  [88, 34, "var(--primary)"],
  [66, 82, "var(--accent)"],
  [93, 68, "var(--cat-menage)"],
  [80, 90, "var(--cat-festif)"],
];

/** « Dans 18 jours », from today's date in Paris to the party's first day. */
export function countdown(days: string[], now = new Date()): string | null {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now);
  const [first, last] = [days[0], days.at(-1)];
  if (!first || !last || today > last) return null;
  if (today >= first) return "C'est maintenant 🎉";
  const left = Math.round((Date.parse(first) - Date.parse(today)) / 86_400_000);
  return left === 1 ? "C'est demain !" : `Dans ${left} jours`;
}

/** The head of a guest's page: the party, in big. */
export function Hero({ title, days, children }: { title: string; days: string[]; children: ReactNode }) {
  const left = countdown(days);
  return (
    <header className="fete-hero">
      {CONFETTI.map(([x, y, colour]) => (
        <i key={colour} aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, color: colour }} />
      ))}
      <h1 className="relative font-display text-3xl font-extrabold tracking-tight text-ink" style={{ textShadow: "0 0 22px color-mix(in srgb, var(--cat-festif) var(--glow-text), transparent)" }}>
        {title} 🥂
      </h1>
      <div className="relative mt-1 text-sm text-ink">{children}</div>
      {left && <p className="fete-count relative mt-3">{left}</p>}
    </header>
  );
}
