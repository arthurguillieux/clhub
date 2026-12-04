import Link from "next/link";
import type { Crossing } from "@/modules/recos/data/club";
import { miniOf } from "@/core/storage/coverMini";
import { AskButton } from "../recos/[id]/RecoControls";

/**
 * « Ta liste croise le club »: the books one wants to read that someone of the club has — to borrow
 * in the Prêtothèque, or to ask for. Folded under one line, opened at will.
 */
export function Crossings({ list }: { list: Crossing[] }) {
  if (!list.length) return null;
  return (
    <details className="mt-5 rounded-card border border-cat-bricolage/40 bg-cat-bricolage/10 px-4 py-3">
      <summary className="flex min-h-10 cursor-pointer items-center text-sm font-semibold text-ink">
        <span>{`📚 ${list.length === 1 ? "Un livre de ta liste est" : `${list.length} livres de ta liste sont`} chez quelqu'un du club`}</span>
      </summary>
      <ul className="mt-2 flex flex-col gap-2">
        {list.map((c) => (
          <li key={c.recoId} className="flex items-center gap-3">
            <Link href={`/recos/${c.recoId}`} className="h-14 w-10 shrink-0 overflow-hidden rounded bg-line-soft" tabIndex={-1} aria-hidden="true">
              {c.imagePath && (
                // eslint-disable-next-line @next/next/no-img-element -- a cover's small copy
                <img src={miniOf(c.imagePath) ?? undefined} alt="" className="h-full w-full object-cover" />
              )}
            </Link>
            <div className="min-w-0 text-sm">
              <Link href={`/recos/${c.recoId}`} className="font-semibold text-ink hover:underline">
                {c.title}
              </Link>
              <p className="text-muted">
                {c.holders.map((h, i) => (
                  <span key={h.memberId}>
                    {i > 0 && " · "}
                    {h.itemSlug ? (
                      <Link href={`/pretotheque/${h.itemSlug}`} className="font-semibold text-cat-bricolage hover:underline">
                        À emprunter chez {h.name}
                      </Link>
                    ) : (
                      <>
                        Chez {h.name} — <AskButton recoId={c.recoId} ownerId={h.memberId} name={h.name} />
                      </>
                    )}
                  </span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
