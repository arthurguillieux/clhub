/**
 * What is being built: everyone sees it from outside, with its « en construction » sign. Only whoever leads the works
 * (data/builder.ts) walks past it, until it opens for good: `open` turns true here.
 */
export interface Site {
  n: string;
  open: boolean;
  /** On the sign. */
  text: string;
}
export const SITES = {
  bois: { n: "Les Bois perdus", open: false, text: "Le chantier est fermé au public. Ceux qui y sont entrés pour poser le panneau ont mis trois jours à retrouver la sortie." },
} as const satisfies Record<string, Site>;
export type SiteKey = keyof typeof SITES;
export const isSite = (k: string): k is SiteKey => k in SITES;
/** May one go in? `builder`: they lead the works. */
export const opensTo = (k: SiteKey, builder: boolean) => builder || SITES[k].open;
