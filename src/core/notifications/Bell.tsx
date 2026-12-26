"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setPresence, usePresence } from "@/core/presence/store";
import { formatRelative } from "@/core/ui/relativeTime";
import { bellAction, markAllReadAction, markReadAction, type BellItem } from "./actions";

/** The bell, in the header: how many notifications wait, and the window that lists them, read or not. */
export function Bell() {
  const unread = usePresence().unread ?? 0;
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<BellItem[] | "failed" | null>(null);

  useEffect(() => {
    const d = box.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  const show = async () => {
    setOpen(true);
    try {
      const list = await bellAction();
      setItems(list);
      setPresence({ unread: list.filter((n) => !n.read).length });
    } catch {
      setItems((was) => was ?? "failed");
    }
  };
  const list = Array.isArray(items) ? items : [];
  const read = (n: BellItem) => {
    if (n.read) return;
    setItems(list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    setPresence({ unread: Math.max(0, unread - 1) });
    void markReadAction(n.id).catch(() => {});
  };
  const readAll = () => {
    setItems(list.map((x) => ({ ...x, read: true })));
    setPresence({ unread: 0 });
    void markAllReadAction().catch(() => {});
  };
  const label = unread ? `Notifications : ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications";

  return (
    <>
      <button type="button" onClick={() => void show()} aria-label={label} title={label} className="relative -m-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span aria-hidden="true" className="absolute top-1 right-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[11px] leading-4 font-bold text-accent-ink">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      <dialog
        ref={box}
        aria-label="Notifications"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="mx-auto mt-16 mb-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60"
      >
        {open && (
          <div className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-extrabold">Notifications</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="-m-2 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">
                ✕
              </button>
            </div>
            {items === null ? (
              <p className="mt-3 text-sm text-muted">Un instant…</p>
            ) : items === "failed" ? (
              <p className="mt-3 text-sm text-muted">Pas de connexion : referme et réessaie.</p>
            ) : list.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Rien pour l&apos;instant.</p>
            ) : (
              <ul className="mt-2 max-h-[55vh] divide-y divide-line-soft overflow-y-auto">
                {list.map((n) => {
                  const body = (
                    <>
                      <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "" : "bg-primary"}`} />
                      <span className={`min-w-0 ${n.read ? "text-muted" : "text-ink"}`}>
                        {!n.read && <span className="sr-only">Non lue : </span>}
                        {n.text}
                        <span className="block text-xs text-muted">{formatRelative(new Date(n.at))}</span>
                      </span>
                    </>
                  );
                  const cls = "flex w-full gap-3 py-3 text-left text-sm";
                  return (
                    <li key={n.id}>
                      {n.href ? (
                        <Link
                          href={n.href}
                          className={`${cls} hover:underline`}
                          onClick={() => {
                            read(n);
                            setOpen(false);
                          }}
                        >
                          {body}
                        </Link>
                      ) : n.read ? (
                        <div className={cls}>{body}</div>
                      ) : (
                        <button type="button" className={cls} onClick={() => read(n)}>
                          {body}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 border-t border-line-soft pt-2 text-sm font-semibold">
              {list.some((n) => !n.read) && (
                <button type="button" onClick={readAll} className="min-h-11 text-primary hover:underline">
                  Tout marquer comme lu
                </button>
              )}
              <Link href="/settings/notifications" onClick={() => setOpen(false)} className="flex min-h-11 items-center text-muted hover:text-ink">
                Les recevoir sur mon téléphone ›
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
