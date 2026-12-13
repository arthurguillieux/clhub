"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/core/ui/components/Button";
import type { EditionView } from "@/modules/nouvel-an/data";
import { Window } from "../Window";
import { tone } from "../fete";
import type { Run } from "../kit";
import type { Split } from "@/modules/nouvel-an/domain/plan";

export type P = { view: EditionView; run: Run; pending: boolean };
export type Guest = EditionView["guests"][number];

export const first = (name: string) => name.split(" ")[0] ?? name;
export const s = (n: number) => (n > 1 ? "s" : "");
export const field = "flex flex-col gap-1.5 text-sm text-muted";
export const SPLIT_LABEL: Record<Split, string> = { presence: "selon les jours de présence", equal: "à parts égales", options: "selon l'option de chacun" };
/** The card that holds rows. */
export const rows = "divide-y divide-line-soft overflow-hidden";

/** Whether the club can write to them itself: an account, or a mail. */
export const reachable = (g: Guest) => g.isMember || !!g.email;

/**
 * Something one touches to open its window: a line of the page (`line`), or a button. The window
 * gets a way to close itself once it is done.
 */
export function Opener({ icon, title, end, heading, colour, look = "line", label, children }: { icon: string; title: string; end?: ReactNode; heading?: string; colour?: string; look?: "line" | "solid" | "soft"; label?: string; children: ReactNode | ((close: () => void) => ReactNode) }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div style={colour ? tone(colour) : undefined} className={look === "soft" ? "" : "w-full"}>
      {look === "line" ? (
        <button type="button" aria-haspopup="dialog" aria-label={label} onClick={() => setOpen(true)} className="fete-line">
          <span aria-hidden="true">{icon}</span>
          <span className="min-w-0">{title}</span>
          <strong className="max-w-[55%] truncate">{end}</strong>
          <span aria-hidden="true">›</span>
        </button>
      ) : (
        <Button type="button" variant={look === "soft" ? "ghost" : undefined} aria-haspopup="dialog" aria-label={label} className={look === "soft" ? "" : "w-full"} onClick={() => setOpen(true)}>
          {title}
        </Button>
      )}
      {open && (
        <Window title={heading ?? title.replace(/^＋ /, "")} icon={icon} onClose={close}>
          <div className="flex flex-col gap-3">{typeof children === "function" ? children(close) : children}</div>
        </Window>
      )}
    </div>
  );
}

export function Pill({ colour = "var(--muted)", children }: { colour?: string; children: ReactNode }) {
  return (
    <span className="fete-pill" style={tone(colour)}>
      {children}
    </span>
  );
}

/** One short line of a card; touched, it opens what it is about. */
export function Row({ lead, title, sub, end, done = false, onClick }: { lead?: ReactNode; title: string; sub?: string; end?: ReactNode; done?: boolean; onClick?: () => void }) {
  const inside = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[0.92rem] font-bold ${done ? "text-muted line-through" : "text-ink"}`}>{title}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
      {end}
    </>
  );
  return onClick ? (
    <button type="button" aria-haspopup="dialog" onClick={onClick} className="fete-item">
      {inside}
    </button>
  ) : (
    <div className="fete-item">{inside}</div>
  );
}

/** The folded rest of a window: what is rarely needed. */
export function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="rounded-xl border px-3.5">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm">{title}</summary>
      <div className="flex flex-col gap-3 pb-3.5">{children}</div>
    </details>
  );
}

/** What the model offers, to take one by one: nothing is there until someone asks for it. */
export function Suggestions({ title, items, onAdd, pending }: { title: string; items: { key: string; label: string; hint: string }[]; onAdd: (key: string) => void; pending: boolean }) {
  if (!items.length) return null;
  return (
    <More title={`✨ ${title} (${items.length})`}>
      <ul className="divide-y divide-line-soft">
        {items.map((it) => (
          <li key={it.key} className="flex items-center justify-between gap-3 py-1.5 text-sm">
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{it.label}</span>
              <span className="block text-xs text-muted">{it.hint}</span>
            </span>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => onAdd(it.key)}>
              Ajouter
            </Button>
          </li>
        ))}
      </ul>
    </More>
  );
}

/** Saves some of the settings, the others as they are. */
export const settings = (view: EditionView, change: Record<string, unknown>) => ({
  type: "settings",
  title: view.title,
  startsOn: view.startsOn,
  endsOn: view.endsOn,
  place: view.place,
  message: view.message,
  paymentInfo: view.paymentInfo,
  headcountOverride: view.headcountOverride ?? "",
  ...change,
});
