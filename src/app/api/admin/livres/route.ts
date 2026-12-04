import { count, eq, notInArray } from "drizzle-orm";
import { isAdminModeActive } from "@/core/auth/admin";
import { db } from "@/core/db/client";
import { reco, shelfEntry } from "@/core/db/schema";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * The club's books, films and series as a CSV (admin mode only): to sort them all at once — their
 * genres, a wrong rayon — and bring the result back as a migration. Works only, no member's name.
 */
export async function GET() {
  if (!(await isAdminModeActive())) return new Response("Introuvable", { status: 404 });
  const rows = await db
    .select({ id: reco.id, shelf: reco.shelf, title: reco.title, creator: reco.creator, year: reco.year, isbn: reco.isbn, genres: reco.genres, shelfByHand: reco.shelfByHand, genresByHand: reco.genresByHand, shelves: count(shelfEntry.memberId) })
    .from(reco)
    .leftJoin(shelfEntry, eq(shelfEntry.recoId, reco.id))
    .where(notInArray(reco.shelf, ["musique", "audio", "jeu-video", "jeu-societe"]))
    .groupBy(reco.id)
    .orderBy(reco.shelf, reco.title);
  const head = ["id", "rayon", "titre", "auteur", "annee", "isbn", "genres", "rayon_a_la_main", "genres_a_la_main", "bibliotheques"];
  const lines = rows.map((r) => [r.id, r.shelf, r.title, r.creator, r.year, r.isbn, r.genres.join("|"), r.shelfByHand ? "oui" : "", r.genresByHand ? "oui" : "", r.shelves].map(cell).join(";"));
  const day = new Date().toISOString().slice(0, 10);
  return new Response(`\uFEFF${[head.join(";"), ...lines].join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="clhub-livres-${day}.csv"`, "Cache-Control": "no-store" },
  });
}
