import Link from "next/link";
import { SectionTitle } from "@/core/ui/components/Heading";
import { memberTops } from "@/modules/recos/data/recos";
import { SHELVES } from "@/modules/recos/domain/shelves";
import { Cover } from "./Cover";
import { ShelfIcon } from "./ShelfIcon";

/** A member's top 3 per shelf, on their page: three covers a shelf, unordered. Nothing at all: nothing shown. */
export async function MemberTops({ memberId, name, self }: { memberId: string; name: string; self: boolean }) {
  const tops = await memberTops(memberId);
  if (tops.length === 0) {
    return self ? (
      <section className="mt-8">
        <SectionTitle>Mes tops</SectionTitle>
        <p className="mt-2 text-sm text-muted">
          Sur une reco que tu recommandes, touche « Mettre dans mon top 3 » : tes trois préférés de chaque rayon s&apos;afficheront ici.{" "}
          <Link href="/recos" className="font-semibold text-ink underline underline-offset-2">
            Les recos
          </Link>
        </p>
      </section>
    ) : null;
  }
  return (
    <section className="mt-8">
      <SectionTitle>{self ? "Mes tops" : `Les tops de ${name}`}</SectionTitle>
      <div className="mt-3 flex flex-col gap-6">
        {SHELVES.map((shelf) => {
          const mine = tops.filter((t) => t.shelf === shelf.id);
          if (mine.length === 0) return null;
          return (
            <div key={shelf.id}>
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] text-cat-bricolage uppercase">
                <ShelfIcon shelf={shelf.id} size={14} />
                {shelf.name}
              </p>
              <ul className="mt-2 grid grid-cols-3 gap-3 sm:max-w-md">
                {mine.map((t) => (
                  <li key={t.id}>
                    <Link href={`/recos/${t.id}`} className="block rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                      <Cover shelf={t.shelf} title={t.title} src={t.imagePath} />
                      <p className="mt-1.5 line-clamp-2 text-xs leading-snug font-semibold text-ink">{t.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
