"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { decodeBabelio, parseBabelioCsv, type BabelioBook } from "@/modules/recos/domain/library";
import { BOOK_SHELF_IDS, shelfOf } from "@/modules/recos/domain/shelves";
import { importBabelioAction, type ImportState } from "../actions";
import { CoverProgress } from "../CoverProgress";

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("fr-FR")} ${n > 1 ? many : one}`;

/**
 * Babelio's export file, read here in the browser: what's in it first, then « Importer » sends the
 * books (titles, ISBN, statuses, stars) — never the file itself.
 */
export function BabelioImport() {
  const [books, setBooks] = useState<BabelioBook[] | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [owned, setOwned] = useState(false);
  const [discreet, setDiscreet] = useState(false);
  const [state, setState] = useState<ImportState>({ status: "idle" });
  const [pending, start] = useTransition();

  async function read(file: File | undefined) {
    setProblem(null);
    setBooks(null);
    setState({ status: "idle" });
    if (!file) return;
    setFileName(file.name);
    if (file.size > 10_000_000) {
      setProblem("Ce fichier est bien lourd pour un export Babelio (plus de 10 Mo).");
      return;
    }
    const found = parseBabelioCsv(decodeBabelio(new Uint8Array(await file.arrayBuffer())));
    if (found.length === 0) setProblem("Je n'y trouve aucun livre : est-ce bien le fichier .csv exporté de Babelio ?");
    else setBooks(found);
  }

  if (state.status === "done") {
    const r = state.result;
    return (
      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-cat-bricolage/50 bg-cat-bricolage/10 p-5">
        <p className="font-display text-lg font-extrabold text-ink">C’est fait : {plural(r.books, "livre", "livres")} dans ta bibliothèque.</p>
        <p className="text-sm text-ink [text-align:justify] hyphens-auto">
          {[
            r.created > 0 ? `${plural(r.created, "nouvelle fiche", "nouvelles fiches")}.` : null,
            r.matched > 0 ? `${plural(r.matched, "livre était", "livres étaient")} déjà dans le club : ta lecture s’ajoute à leur fiche.` : null,
            r.moved > 0 ? `${plural(r.moved, "fiche a changé", "fiches ont changé")} de rayon (mangas, comics, livres pour enfants…).` : null,
            "Rien n’est passé dans les actus.",
          ]
            .filter(Boolean)
            .join(" ")}
        </p>
        {r.covers > 0 && (
          <>
            <p className="text-sm text-ink [text-align:justify] hyphens-auto">
              Les couvertures arrivent petit à petit ({plural(r.covers, "livre", "livres")}, environ {Math.max(1, Math.round((r.covers * 1.2) / 60))} min) : tu peux suivre ici ou sur ta bibliothèque, et tu auras une notification à la fin.
            </p>
            <CoverProgress initial={null} watch />
          </>
        )}
        <Link href="/bibliotheque" className="inline-flex min-h-11 items-center self-start rounded-md bg-cat-bricolage px-5 text-sm font-bold text-black">
          Voir ma bibliothèque
        </Link>
      </div>
    );
  }

  const count = (pred: (b: BabelioBook) => boolean) => books?.filter(pred).length ?? 0;

  return (
    <div className="mt-6 flex flex-col gap-5">
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-surface p-5 text-center hover:border-cat-bricolage focus-within:ring-2 focus-within:ring-primary">
        <span className="text-sm font-semibold text-ink">{fileName ?? "Choisir le fichier exporté de Babelio"}</span>
        <span className="text-xs text-muted">{fileName ? "Toucher pour en choisir un autre" : "Un fichier .csv"}</span>
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void read(e.target.files?.[0])} />
      </label>

      {problem && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {problem}
        </p>
      )}

      {books && (
        <>
          <div className="rounded-xl border border-line bg-surface p-4">
            <p className="font-display text-lg font-extrabold text-ink">{plural(books.length, "livre", "livres")}</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-muted">
              <li>
                {[
                  [count((b) => b.status === "lu"), "lu", "lus"] as const,
                  [count((b) => b.status === "en-cours"), "en cours", "en cours"] as const,
                  [count((b) => b.status === "a-lire"), "à lire", "à lire"] as const,
                  [count((b) => !b.status), "sans statut (ignoré)", "sans statut (ignorés)"] as const,
                ]
                  .filter(([n]) => n > 0)
                  .map(([n, one, many]) => plural(n, one, many))
                  .join(", ")}
              </li>
              <li>
                {plural(count((b) => b.rating !== null), "noté", "notés")} en étoiles, {plural(count((b) => !!b.isbn), "avec son ISBN", "avec leur ISBN")}
              </li>
              <li>
                Rangés en{" "}
                {BOOK_SHELF_IDS.map((id) => [shelfOf(id).name.toLowerCase(), count((b) => b.shelf === id)] as const)
                  .filter(([, n]) => n > 0)
                  .map(([name, n]) => `${name} : ${n}`)
                  .join(", ")}
                , d’après le code-barres, l’éditeur et le titre : une fiche mal rangée se corrige ensuite.
              </li>
            </ul>
            <p className="mt-3 text-xs text-muted">Par exemple : {books.slice(0, 3).map((b) => `« ${b.title} »`).join(", ")}…</p>
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
              <input type="checkbox" checked={owned} onChange={(e) => setOwned(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]" />
              <span>
                Ces livres sont chez moi
                <span className="block text-xs text-muted">« Je l’ai » sur chacun. Pour en prêter un, tu le mettras dans la Prêtothèque depuis sa fiche.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
              <input type="checkbox" checked={discreet} onChange={(e) => setDiscreet(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]" />
              <span>
                Discret
                <span className="block text-xs text-muted">Les autres ne verront pas ces livres dans ta bibliothèque.</span>
              </span>
            </label>
          </div>

          {state.status === "error" && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {state.message}
            </p>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setState(await importBabelioAction(books, { owned, discreet }).catch(() => ({ status: "error" as const, message: "L'import n'a pas marché : réessaie dans un moment." }))))}
            className="inline-flex min-h-12 items-center justify-center self-start rounded-md bg-cat-bricolage px-6 text-sm font-bold text-black disabled:opacity-60"
          >
            {pending ? "Import en cours…" : `Importer les ${plural(books.length, "livre", "livres")}`.replace("les 1 livre", "le livre")}
          </button>
          <p className="text-xs text-muted">Un livre déjà dans ta bibliothèque n’est pas compté deux fois : tu peux réimporter plus tard sans crainte.</p>
        </>
      )}
    </div>
  );
}
