/**
 * What is being built: everyone sees it from outside, with its « en construction » sign. Only the admins
 * (data/builder.ts) walk past it, until it opens for good: `open` turns true here.
 */
export interface Site {
  n: string;
  open: boolean;
  /** On the sign. */
  text: string;
}
export const SITES = {
  bois: { n: "Les Bois perdus", open: true, text: "" },
  sud: { n: "La route du sud", open: false, text: "Le professeur Saule monte la garde." },
  livres: { n: "La bibliothèque", open: false, text: "" },
  communs: { n: "Le potager et les chèvres", open: true, text: "" },
} as const satisfies Record<string, Site>;
export type SiteKey = keyof typeof SITES;
/** May one go in? `builder`: the signs let them through. */
export const opensTo = (k: SiteKey, builder: boolean) => builder || SITES[k].open;
