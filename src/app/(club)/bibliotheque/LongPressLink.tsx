"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";

const HOLD_MS = 450;

/**
 * A link that also answers a long press (half a second, finger still): the press does its own thing
 * and the tap that ends it doesn't open the page. The phone's own long-press menu (« Ouvrir dans
 * un onglet », the preview) is kept away while it's on.
 */
export function LongPressLink({ href, onLongPress, enabled, className, label, children }: { href: string; onLongPress: () => void; enabled: boolean; className: string; label?: string; children: ReactNode }) {
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);

  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };

  if (!enabled) {
    return (
      <Link href={href} className={className} aria-label={label}>
        {children}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      aria-label={label}
      draggable={false}
      className={`${className} select-none [-webkit-touch-callout:none]`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        fired.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        stop();
        timer.current = window.setTimeout(() => {
          timer.current = null;
          fired.current = true;
          navigator.vibrate?.(25);
          onLongPress();
        }, HOLD_MS);
      }}
      onPointerMove={(e) => {
        // Scrolling the page is not a long press.
        if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) stop();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (fired.current) {
          // Not a visit: the page stays, and nothing around it hears of a click.
          e.preventDefault();
          e.stopPropagation();
          fired.current = false;
        }
      }}
    >
      {children}
    </Link>
  );
}
