"use client";

import type { ReactNode } from "react";

export interface ShelfChip {
  key: string;
  label: string;
  icon?: ReactNode;
  count?: number;
  on: boolean;
  toggle: () => void;
}

/** The shelves and the like on one line that slides under the finger; on a computer, on as many lines as it takes. */
export function ShelfChips({ label, chips }: { label: string; chips: ShelfChip[] }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 mt-3 flex gap-2 overflow-x-auto pr-10 pl-4 [mask-image:linear-gradient(to_right,#000_calc(100%-44px),transparent)] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 sm:[mask-image:none] [&::-webkit-scrollbar]:hidden">
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          aria-pressed={c.on}
          onClick={c.toggle}
          className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${c.on ? "bg-cat-bricolage text-black" : "bg-surface-raised text-ink/85 hover:text-ink"}`}
        >
          {c.icon}
          {c.label}
          {c.count !== undefined && <span className="text-xs font-medium tabular-nums opacity-70">{c.count}</span>}
        </button>
      ))}
    </div>
  );
}
