"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { miniOf } from "@/core/storage/coverMini";
import type { ShopAnswer } from "@/modules/recos/data/club";
import { BarcodeScanner } from "../BarcodeScanner";
import { shopNoteAction, shopScanAction } from "../actions";
import { AskButton } from "../../recos/[id]/RecoControls";

/** The verdict first, in big: what matters in a shop is whether to buy it. */
function verdict(a: ShopAnswer): { line: string; tone: "have" | "club" | "none" } {
  if (a.mine?.owned) return { line: "Tu l'as déjà, chez toi.", tone: "have" };
  if (a.mine?.status === "lu") return { line: "Tu l'as déjà lu.", tone: "have" };
  if (a.holders.length) return { line: `${a.holders.map((h) => h.name).join(", ")} ${a.holders.length > 1 ? "l'ont" : "l'a"} : pas besoin de l'acheter !`, tone: "club" };
  if (a.mine?.status === "a-lire") return { line: "Il est dans ta liste, et personne au club ne l'a.", tone: "none" };
  return { line: "Personne au club ne l'a.", tone: "none" };
}

/**
 * « En librairie »: scan (or type) a book's barcode, read the answer, note it if it tempts,
 * scan the next one.
 */
export function ShopScanner() {
  const [scanning, setScanning] = useState(false);
  const [typed, setTyped] = useState("");
  const [answer, setAnswer] = useState<ShopAnswer | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [noted, setNoted] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const check = (code: string) => {
    setScanning(false);
    setProblem(null);
    setNoted(null);
    start(async () => {
      const r = await shopScanAction(code).catch(() => ({ ok: false as const, message: "Pas de réponse : réessaie." }));
      if (r.ok) setAnswer(r.answer);
      else {
        setAnswer(null);
        setProblem(r.message);
      }
    });
  };

  const v = answer ? verdict(answer) : null;
  return (
    <div className="mt-6 flex flex-col gap-4">
      {!answer && (
        <>
          <Button type="button" variant="accent" onClick={() => setScanning(true)} disabled={pending} className="min-h-14 text-base">
            {pending ? "Je cherche…" : "📷 Scanner un livre"}
          </Button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) check(typed.trim());
            }}
            className="flex gap-2"
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              inputMode="numeric"
              placeholder="ou tape l'ISBN (978…)"
              aria-label="L'ISBN du livre"
              className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm text-ink"
            />
            <Button type="submit" variant="ghost" disabled={pending || !typed.trim()}>
              Chercher
            </Button>
          </form>
        </>
      )}
      {scanning && <BarcodeScanner onCode={check} onClose={() => setScanning(false)} />}
      {problem && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {problem}
        </p>
      )}

      {answer && v && (
        <section aria-label="La réponse" className="rounded-card border border-line bg-surface p-4">
          <div className="flex gap-4">
            <div className="h-28 w-20 shrink-0 overflow-hidden rounded-md bg-line-soft">
              {answer.image && (
                // eslint-disable-next-line @next/next/no-img-element -- a cover, the club's or the catalogue's
                <img src={miniOf(answer.image) ?? answer.image} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-ink">{answer.title}</p>
              {answer.creator && <p className="text-sm text-muted">{answer.creator}</p>}
              <p role="status" className={`mt-2 font-display text-lg font-extrabold ${v.tone === "have" ? "text-cat-bricolage" : v.tone === "club" ? "text-primary" : "text-ink"}`}>
                {v.line}
              </p>
            </div>
          </div>

          {answer.holders.length > 0 && !answer.mine?.owned && (
            <ul className="mt-3 flex flex-col gap-1 text-sm">
              {answer.holders.map((h) => (
                <li key={h.memberId}>
                  {h.itemSlug ? (
                    <Link href={`/pretotheque/${h.itemSlug}`} className="font-semibold text-cat-bricolage hover:underline">
                      L&apos;emprunter à {h.name} ›
                    </Link>
                  ) : (
                    answer.recoId && <AskButton recoId={answer.recoId} ownerId={h.memberId} name={h.name} />
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {!answer.mine?.owned && !answer.mine?.status && !noted && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await shopNoteAction(answer).catch(() => ({ ok: false as const, message: "Pas noté : réessaie." }));
                    if (r.ok) {
                      setNoted(r.recoId);
                      setAnswer({ ...answer, recoId: r.recoId, mine: { owned: false, status: "a-lire" } });
                    } else setProblem(r.message);
                  })
                }
              >
                Je le note
              </Button>
            )}
            {noted && <p className="self-center text-sm text-primary">Noté dans ta liste ✓</p>}
            {answer.recoId && (
              <Link href={`/recos/${answer.recoId}`} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-muted hover:text-ink">
                Voir la fiche
              </Link>
            )}
            <Button
              type="button"
              variant="accent"
              onClick={() => {
                setAnswer(null);
                setTyped("");
                setScanning(true);
              }}
            >
              Scanner un autre livre
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
