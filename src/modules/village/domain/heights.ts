/**
 * How high each piece reaches, in cells, as it is drawn (engine/heights.test.ts measures the drawings). It says what can
 * go beneath what: two pieces are only in each other's way where they overlap on the ground and in height.
 */
const IN: Record<string, number> = { canape: 0.95, fauteuil: 1, table: 0.63, manger: 1.05, biblio: 2.1, borne: 1.95, tableau: 2.6, liege: 2.28, lit: 1.1, berceau: 1.53, bureau: 1.35, chem: 2.7, lampe: 1.8, plante: 1.42, tapis: 0.07, pouf: 0.52, tv: 1.55, piano: 1.67, aqua: 1.35, photo: 1.46, fourneau: 1.25, frigo: 1.9, ilot: 1.22, recettes: 0.91, ardoise: 2.05, armoire: 2.2, commode: 1.09, baignoire: 1, douche: 1.8, lavabo: 2, wc: 0.95, machine: 0.95, panier: 0.7, gamelle: 0.18, chat: 0.68, sapin: 2.37, cadeaux: 0.55, bougies: 1.04, lutin: 1.22, bonh: 1.42, citr: 0.61, fant: 1.45, chaud: 0.82, chaussettes: 1.62, train: 1.08, rennep: 1.07, toile: 1.35, squel: 1.51, neon: 1.6, juke: 1.41, facettes: 1.76, trone: 1.75, lave: 1.39, telescope: 1.51, maquette: 1.04, cage: 1.74 };
const OUT: Record<string, number> = { sapin: 2.23, arbre: 2.36, buisson: 0.56, banc: 0.93, terrasse: 0.13, salonext: 0.76, bassin: 0.19, potager: 0.46, lanterne: 1.45, barbecue: 0.9, balancoire: 1.55, voiture: 1.06, niche: 0.85, bonh: 1.56, traineau: 1.19, renne: 1.72, sucre: 1.53, paquets: 0.78, arche: 2.47, citrouilles: 0.66, fantome: 1.46, tombe: 0.92, epouvantail: 1.74, toiles: 1.64, fontaine: 1.52, dindonor: 1.29, lampions: 2.3, fusee: 2.35, drapeau: 2.68, paillasson: 0.09, nichoir: 1.79, mangeoire: 1.72, bainoiseaux: 1.02 };
/** Not measured yet: nothing passes above. */
const UNKNOWN = 3;
export const heightOf = (where: "in" | "out", k: string): number => (where === "in" ? IN : OUT)[k] ?? UNKNOWN;
