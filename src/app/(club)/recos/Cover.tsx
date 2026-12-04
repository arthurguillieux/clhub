import { shelfOf, type ShelfId } from "@/modules/recos/domain/shelves";
import { ShelfIcon } from "./ShelfIcon";
import { miniOf } from "@/core/storage/coverMini";

/**
 * A reco's cover in an upright frame, like books on a shelf. Square pictures (albums, podcasts,
 * board game boxes) and wide ones (videos) sit whole on a blurred copy of themselves rather than
 * being cropped; no picture: a plain cover with the shelf's icon and the title, like a book's spine.
 */
export function Cover({ shelf, title, src: original, className = "", full = false }: { shelf: ShelfId; title: string; src: string | null; className?: string; full?: boolean }) {
  // In grids, the small copy; on a fiche (`full`), the cover itself.
  const src = full ? original : miniOf(original);
  const square = shelfOf(shelf).cover === "square";
  return (
    <div className={`relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-surface-raised ring-1 ring-line ${className}`}>
      {src ? (
        square ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- the blurred backdrop of a square cover */}
            <img src={src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element -- a cover stored under /uploads */}
            <img src={src} alt="" className="absolute inset-x-0 top-1/2 w-full -translate-y-1/2 object-contain shadow-lg" />
          </>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- a cover stored under /uploads
          <img src={src} alt="" className="h-full w-full object-cover" />
        )
      ) : (
        <div className="flex h-full flex-col justify-between bg-gradient-to-br from-surface-raised to-surface p-3 text-muted">
          <ShelfIcon shelf={shelf} size={26} className="text-cat-bricolage" />
          <p className="line-clamp-5 font-display text-sm leading-tight font-extrabold text-ink [text-wrap:balance]">{title}</p>
        </div>
      )}
    </div>
  );
}
