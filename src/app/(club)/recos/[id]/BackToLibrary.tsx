"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { BACK_KEY, type Back } from "../../bibliotheque/Shelves";

const noop = () => () => {};
/** The way back left by the Bibliothèque, if it's from the last half hour. */
function read(): string | null {
  const raw = window.sessionStorage.getItem(BACK_KEY);
  try {
    return raw && Date.now() - (JSON.parse(raw) as Back).at < 30 * 60_000 ? raw : null;
  } catch {
    return null;
  }
}

/**
 * The fiche's way back. Opened from a Bibliothèque (a moment ago): back to it, where one was in it —
 * even once the work is recommended. Otherwise the usual link (its shelf in the recos).
 */
export function BackToLibrary({ recoId, children }: { recoId: string; children: ReactNode }) {
  const raw = useSyncExternalStore(noop, read, () => null);
  let back: Back | null = null;
  try {
    back = raw ? (JSON.parse(raw) as Back) : null;
  } catch {
    back = null;
  }
  if (!back || back.to !== `/recos/${recoId}` || !back.label) return <>{children}</>;
  return (
    <Link href={back.where} className="text-sm font-medium text-muted hover:text-ink">
      ← {back.label}
    </Link>
  );
}
