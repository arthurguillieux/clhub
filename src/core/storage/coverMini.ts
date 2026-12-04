/**
 * A cover's small copy, for grids and shelves: 320 px instead of 800 (a library of hundreds of
 * books loads several times lighter on a phone). Made on first request by /api/couverture, kept
 * next to the original, cached for good by the browser (the file names never change). Anything
 * that isn't a reco cover under /uploads comes back as is.
 */
export function miniOf(src: string | null): string | null {
  const m = src ? /^\/uploads\/recos\/([\w.-]+\.webp)$/.exec(src) : null;
  return m ? `/api/couverture/${m[1]}` : src;
}
