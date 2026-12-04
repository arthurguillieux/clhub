"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { BACK_KEY } from "./Shelves";

/**
 * A fiche opened from the Bibliothèque comes up from the bottom, over the shelves: they stay where
 * one was, dimmed above it. Closed by the « Fermer » button, a tap on the shelves, Échap, the
 * phone's back, or pulled down by its handle.
 */
export function FicheSheet({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const close = () => router.back();

  // Where the shelves were when the fiche came up: once something changed in it (a rayon, a
  // status), Next.js scrolls the page back to the top on the way back — so it's put back there.
  const shelvesAt = useRef<number | null>(null);
  useEffect(() => {
    shelvesAt.current ??= window.scrollY;
    panel.current?.focus({ preventScroll: true });
    // The shelves below don't scroll while the fiche is up.
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.back();
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
      const y = shelvesAt.current ?? 0;
      const onShelves = () => window.location.pathname.startsWith("/bibliotheque");
      const putBack = () => {
        if (onShelves() && Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: "instant" });
      };
      window.setTimeout(() => {
        // Back on the shelves (not gone elsewhere): they never left, nothing to put back later.
        // Only now: a moment later, the next fiche may already be on its way, its way back noted.
        if (onShelves()) window.sessionStorage.removeItem(BACK_KEY);
        putBack();
      }, 0);
      window.setTimeout(putBack, 150);
      window.setTimeout(putBack, 400);
    };
  }, [router]);

  const pullTo = (dy: number) => {
    if (panel.current) panel.current.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <div aria-hidden="true" onClick={close} className="absolute inset-0 animate-[sheet-veil_200ms_ease-out] bg-black/55 backdrop-blur-[2px] motion-reduce:animate-none" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="absolute inset-x-0 top-[10vh] bottom-0 mx-auto flex max-w-3xl animate-[sheet-up_260ms_cubic-bezier(0.2,0.8,0.2,1)] flex-col rounded-t-[22px] border-t border-line bg-ground shadow-[0_-18px_50px_rgba(0,0,0,0.6)] outline-none motion-reduce:animate-none sm:top-[6vh] sm:border-x"
      >
        <div
          className="flex shrink-0 touch-none items-center justify-between gap-3 px-4 pt-2 pb-1"
          onPointerDown={(e) => {
            if ((e.target as Element).closest("button")) return;
            drag.current = { y: e.clientY, dy: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            drag.current.dy = e.clientY - drag.current.y;
            pullTo(drag.current.dy);
          }}
          onPointerUp={() => {
            const dy = drag.current?.dy ?? 0;
            drag.current = null;
            if (dy > 90) close();
            else pullTo(0);
          }}
          onPointerCancel={() => {
            drag.current = null;
            pullTo(0);
          }}
        >
          <span className="w-16" />
          <span aria-hidden="true" className="h-1.5 w-12 cursor-grab rounded-full bg-line" />
          <button type="button" onClick={close} className="min-h-11 w-16 text-right text-sm font-semibold text-muted hover:text-ink">
            Fermer
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6">{children}</div>
      </div>
    </div>
  );
}
