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
  bois: { n: "Les Bois perdus", open: false, text: "Le chantier est fermé au public. Ceux qui y sont entrés pour poser le panneau ont mis trois jours à retrouver la sortie." },
  sud: { n: "La route du sud", open: false, text: "Le professeur Saule monte la garde." },
  // Nothing is seen of them until they open: no sign either.
  communs: { n: "Le potager et les chèvres", open: false, text: "" },
} as const satisfies Record<string, Site>;
export type SiteKey = keyof typeof SITES;
/** May one go in? `builder`: the signs let them through. */
export const opensTo = (k: SiteKey, builder: boolean) => builder || SITES[k].open;
