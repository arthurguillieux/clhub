"use client";

import { useContext, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/core/ui/components/Button";
import { ErrorLine, LastError } from "./kit";

/** A small window over the page (from the bottom on a phone). */
export function Window({ title, icon, onClose, children }: { title: string; icon: string; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const { error, clear } = useContext(LastError);
  // Closed, it takes its error along.
  useEffect(() => clear, [clear]);
  // Words being typed aren't lost to a touch beside the window: « Fermer » alone closes it then.
  const typing = useRef(false);
  const leave = () => !typing.current && onClose();
  // A finger (or the wheel) on the window moves the window only; beside it, the page. React's own
  // listeners are passive: they couldn't hold the page back.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    let from = { x: 0, y: 0 };
    const hold = (e: Event, down: number) => {
      for (let n = e.target as HTMLElement | null; n; n = n.parentElement) {
        const scrolls = n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY);
        if (scrolls && (down > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return;
        if (n === el) break;
      }
      if (e.cancelable) e.preventDefault();
    };
    const start = (e: TouchEvent) => {
      from = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY };
    };
    const move = (e: TouchEvent) => {
      const [dx, dy] = [from.x - e.touches[0]!.clientX, from.y - e.touches[0]!.clientY];
      if (e.touches.length === 1 && Math.abs(dy) >= Math.abs(dx)) hold(e, dy);
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && e.deltaY) hold(e, e.deltaY);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("wheel", wheel);
    };
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center" onClick={(e) => e.target === e.currentTarget && leave()}
      onInput={(e) => {
        const at = e.target as HTMLInputElement;
        e.stopPropagation();
        if (at.matches("textarea, input:not([type=checkbox], [type=radio], [type=date])")) typing.current = at.value !== at.defaultValue;
      }}
      onSubmit={(e) => {
        e.stopPropagation();
        typing.current = false;
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        leave();
      }}
    >
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] border-t-4 border-(--c) bg-surface p-4 pb-8 sm:rounded-[28px]">
        <div className="mb-3 flex items-center gap-2.5">
          <span aria-hidden="true" className="fete-icon">
            {icon}
          </span>
          <p className="min-w-0 flex-1 text-lg font-extrabold text-ink">{title}</p>
          <Button type="button" variant="ghost" autoFocus onClick={onClose}>
            Fermer
          </Button>
        </div>
        {error && (
          <div className="mb-3">
            <ErrorLine error={error} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
