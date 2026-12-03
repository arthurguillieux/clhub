"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition, type ReactNode } from "react";

/**
 * Month to month in the agenda: two large buttons around the month's name, or a swipe across the
 * calendar. The page stays where it is (no jump to the top) and the calendar dims while the next
 * month comes, so a tap always shows it was heard.
 */
export function MonthPager({ label, prev, next, children }: { label: string; prev: string; next: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = (href: string) => start(() => router.push(href, { scroll: false }));

  return (
    <div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(prev)}
          aria-label="Mois précédent"
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold text-ink hover:bg-surface sm:px-4"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">Mois précédent</span>
        </button>
        <span className="font-display text-lg font-extrabold text-ink capitalize" aria-live="polite">
          {label}
        </span>
        <button
          type="button"
          onClick={() => go(next)}
          aria-label="Mois suivant"
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold text-ink hover:bg-surface sm:px-4"
        >
          <span className="hidden sm:inline">Mois suivant</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <div
        aria-busy={pending}
        className={`transition-opacity duration-200 motion-reduce:transition-none ${pending ? "opacity-40" : ""}`}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const from = touch.current;
          const t = e.changedTouches[0];
          touch.current = null;
          if (!from || !t) return;
          const dx = t.clientX - from.x;
          const dy = t.clientY - from.y;
          // A clear sideways swipe only: scrolling down the page never changes the month.
          if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(dx < 0 ? next : prev);
        }}
      >
        {children}
      </div>
    </div>
  );
}
