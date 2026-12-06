"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { ReadingStatus } from "@/modules/recos/domain/library";
import { lendAction, ownAction, readingAction } from "./actions";
import { StarsInput } from "./Stars";

export interface PanelEntry {
  status: ReadingStatus | null;
  finishedOn: string | null;
  rating: number | null;
  owned: boolean;
  itemSlug: string | null;
  discreet: boolean;
}

/**
 * « Ma bibliothèque » on a work's fiche: where one stands with it (in its shelf's words), the day
 * it was finished and the stars, « Je l'ai » (and lending it through the Prêtothèque), « discret ».
 */
export function LibraryPanel({
  recoId,
  entry,
  verbs,
  lendable,
  today,
}: {
  recoId: string;
  entry: PanelEntry | null;
  verbs: { todo: string; doing: string; done: string; when: string; hasDoing: boolean };
  lendable: boolean;
  today: string;
}) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const [lend, setLend] = useState(true);
  const [justLent, setJustLent] = useState<string | null>(null);
  const status = entry?.status ?? null;
  const itemSlug = entry?.itemSlug ?? justLent;

  const setStatus = (next: ReadingStatus | null) => start(() => readingAction(recoId, { status: next }));
  const chip = (st: ReadingStatus, label: string) => (
    <button
      key={st}
      type="button"
      aria-pressed={status === st}
      disabled={pending}
      onClick={() => setStatus(status === st ? null : st)}
      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
        status === st ? "bg-cat-bricolage text-black" : "border border-line text-ink hover:bg-surface"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        {chip("a-lire", verbs.todo)}
        {(verbs.hasDoing || status === "en-cours") && chip("en-cours", verbs.doing)}
        {chip("lu", verbs.done)}
      </div>

      {status === "lu" && (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
            {verbs.when}
            <input
              type="date"
              defaultValue={entry?.finishedOn ?? today}
              max={today}
              onChange={(e) => {
                const v = e.target.value;
                if (/^\d{4}-\d{2}-\d{2}$/.test(v)) start(() => readingAction(recoId, { finishedOn: v }));
              }}
              className="min-h-11 w-44 rounded-md border border-line bg-ground px-3 text-sm text-ink"
            />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink">Ta note</span>
            <StarsInput value={entry?.rating ?? null} onChange={(v) => start(() => readingAction(recoId, { rating: v }))} />
          </div>
        </div>
      )}

      {lendable && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          {entry?.owned ? (
            <>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
                <span className="font-semibold">✓ Je l’ai chez moi</span>
                {itemSlug ? (
                  <Link href={`/pretotheque/${itemSlug}`} className="font-semibold text-cat-bricolage hover:underline">
                    Dans la Prêtothèque ›
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => start(async () => setJustLent(await lendAction(recoId)))}
                    className="font-semibold text-cat-bricolage hover:underline disabled:opacity-60"
                  >
                    Le prêter : le mettre dans la Prêtothèque
                  </button>
                )}
              </p>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(async () => void (await ownAction(recoId, false, false)))}
                className="self-start text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink disabled:opacity-60"
              >
                Je ne l’ai plus
              </button>
              {itemSlug && <p className="text-xs text-muted">« Je ne l’ai plus » laisse l’objet dans la Prêtothèque : retire-le depuis sa page.</p>}
            </>
          ) : asking ? (
            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                <input type="checkbox" checked={lend} onChange={(e) => setLend(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]" />
                <span>
                  Je veux bien le prêter
                  <span className="block text-xs text-muted">Il rejoint la Prêtothèque, réservable comme le reste.</span>
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await ownAction(recoId, true, lend);
                      setJustLent(r.itemSlug);
                      setAsking(false);
                    })
                  }
                  className="inline-flex min-h-11 items-center rounded-md bg-cat-bricolage px-4 text-sm font-bold text-black disabled:opacity-60"
                >
                  {pending ? "Un instant…" : lend ? "Je l’ai, et je le prête" : "Je l’ai"}
                </button>
                <button type="button" onClick={() => setAsking(false)} className="inline-flex min-h-11 items-center rounded-md px-4 text-sm font-semibold text-muted hover:text-ink">
                  Laisser comme c’était
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="inline-flex min-h-11 items-center self-start rounded-md border border-line px-4 text-sm font-semibold text-ink hover:bg-surface-raised">
              Je l’ai chez moi
            </button>
          )}
        </div>
      )}

      {entry && (
        <label className="flex cursor-pointer items-start gap-3 border-t border-line pt-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={entry.discreet}
            disabled={pending}
            onChange={(e) => start(() => readingAction(recoId, { discreet: e.target.checked }))}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]"
          />
          <span>
            Discret
            <span className="block text-xs text-muted">Les autres ne le voient pas dans ta bibliothèque, ni dans les actus.</span>
          </span>
        </label>
      )}
    </div>
  );
}
