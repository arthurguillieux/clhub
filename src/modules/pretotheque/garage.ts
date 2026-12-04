/**
 * « Le tour du garage »: the everyday things a household lends, room by room, ready to tick — the
 * Prêtothèque filled in ten minutes, photos and details later (or never). Each comes with its
 * category, and what a borrower should know for the few that need it. Pure: the page, the action
 * and the category guess of the express fiche share it.
 */
import { fold } from "@/modules/recos/domain/shelves";

export interface GarageThing {
  name: string;
  category: "bricolage" | "jardinage" | "menage" | "festif" | "autre";
  safetyNotes?: string;
  consumables?: string;
  /** Lent a few days at most (a tent for a weekend, a pressure washer for two days). */
  maxLoanDays?: number;
}

const EPI = "Lunettes et gants de protection conseillés.";

export const GARAGE: { room: string; things: GarageThing[] }[] = [
  {
    room: "L'atelier",
    things: [
      { name: "Perceuse-visseuse", category: "bricolage", consumables: "Forets et embouts" },
      { name: "Perceuse à percussion", category: "bricolage", consumables: "Forets béton et bois" },
      { name: "Perforateur", category: "bricolage", consumables: "Forets SDS", safetyNotes: EPI },
      { name: "Visseuse à chocs", category: "bricolage" },
      { name: "Meuleuse d'angle", category: "bricolage", consumables: "Disques", safetyNotes: EPI },
      { name: "Scie sauteuse", category: "bricolage", consumables: "Lames" },
      { name: "Scie circulaire", category: "bricolage", safetyNotes: EPI },
      { name: "Ponceuse orbitale", category: "bricolage", consumables: "Disques abrasifs" },
      { name: "Ponceuse à bande", category: "bricolage", consumables: "Bandes abrasives" },
      { name: "Défonceuse", category: "bricolage", safetyNotes: EPI },
      { name: "Décapeur thermique", category: "bricolage", safetyNotes: "Ça chauffe très fort : à poser sur son support." },
      { name: "Pistolet à colle", category: "bricolage", consumables: "Bâtons de colle" },
      { name: "Agrafeuse murale", category: "bricolage", consumables: "Agrafes" },
      { name: "Niveau laser", category: "bricolage" },
      { name: "Niveau à bulle", category: "bricolage" },
      { name: "Escabeau", category: "bricolage" },
      { name: "Échelle", category: "bricolage" },
      { name: "Serre-joints", category: "bricolage" },
      { name: "Étau", category: "bricolage" },
      { name: "Coffret de douilles", category: "bricolage" },
      { name: "Multimètre", category: "bricolage" },
      { name: "Détecteur de câbles et de métaux", category: "bricolage" },
      { name: "Rallonge électrique", category: "bricolage" },
      { name: "Projecteur de chantier", category: "bricolage" },
      { name: "Aspirateur d'atelier (eau et poussière)", category: "bricolage" },
      { name: "Compresseur", category: "bricolage" },
      { name: "Coupe-carrelage", category: "bricolage", safetyNotes: EPI },
      { name: "Malaxeur", category: "bricolage" },
      { name: "Pistolet à peinture", category: "bricolage" },
      { name: "Décolleuse à papier peint", category: "bricolage" },
      { name: "Diable", category: "bricolage" },
      { name: "Sangles d'arrimage", category: "bricolage" },
    ],
  },
  {
    room: "Le jardin",
    things: [
      { name: "Tondeuse", category: "jardinage", consumables: "Essence ou batterie chargée" },
      { name: "Débroussailleuse", category: "jardinage", consumables: "Fil", safetyNotes: EPI },
      { name: "Taille-haie", category: "jardinage", safetyNotes: EPI },
      { name: "Tronçonneuse", category: "jardinage", consumables: "Huile de chaîne, mélange", safetyNotes: "Pantalon, gants et casque anti-coupure indispensables." },
      { name: "Souffleur de feuilles", category: "jardinage" },
      { name: "Nettoyeur haute pression", category: "jardinage", maxLoanDays: 3 },
      { name: "Scarificateur", category: "jardinage" },
      { name: "Motobineuse", category: "jardinage" },
      { name: "Broyeur de végétaux", category: "jardinage", safetyNotes: EPI },
      { name: "Brouette", category: "jardinage" },
      { name: "Sécateur", category: "jardinage" },
      { name: "Échenilloir", category: "jardinage" },
      { name: "Pulvérisateur", category: "jardinage" },
      { name: "Tuyau d'arrosage", category: "jardinage" },
    ],
  },
  {
    room: "La maison",
    things: [
      { name: "Shampouineuse", category: "menage", consumables: "Produit shampooing" },
      { name: "Nettoyeur vapeur", category: "menage" },
      { name: "Nettoyeur de vitres", category: "menage" },
      { name: "Aspirateur", category: "menage" },
      { name: "Défroisseur vapeur", category: "menage" },
      { name: "Machine à coudre", category: "menage" },
      { name: "Déshumidificateur", category: "menage" },
      { name: "Radiateur d'appoint", category: "menage" },
      { name: "Ventilateur", category: "menage" },
    ],
  },
  {
    room: "Les fêtes",
    things: [
      { name: "Appareil à raclette", category: "festif" },
      { name: "Appareil à fondue", category: "festif" },
      { name: "Crêpière", category: "festif" },
      { name: "Plancha", category: "festif" },
      { name: "Gaufrier", category: "festif" },
      { name: "Barbecue", category: "festif" },
      { name: "Glacière", category: "festif" },
      { name: "Tente de réception", category: "festif", maxLoanDays: 4 },
      { name: "Tables pliantes", category: "festif" },
      { name: "Chaises pliantes", category: "festif" },
      { name: "Vaisselle de fête", category: "festif" },
      { name: "Enceinte", category: "festif" },
      { name: "Vidéoprojecteur", category: "festif" },
      { name: "Écran de projection", category: "festif" },
      { name: "Guirlandes lumineuses", category: "festif" },
      { name: "Fontaine à boissons", category: "festif" },
      { name: "Machine à pop-corn", category: "festif" },
    ],
  },
  {
    room: "Partir",
    things: [
      { name: "Tente", category: "autre", maxLoanDays: 10 },
      { name: "Sacs de couchage", category: "autre" },
      { name: "Matelas gonflable", category: "autre" },
      { name: "Porte-vélos", category: "autre" },
      { name: "Coffre de toit", category: "autre" },
      { name: "Valise", category: "autre" },
    ],
  },
  {
    room: "Les petits",
    things: [
      { name: "Lit parapluie", category: "autre" },
      { name: "Poussette", category: "autre" },
      { name: "Chaise haute", category: "autre" },
      { name: "Porte-bébé", category: "autre" },
      { name: "Siège auto", category: "autre", safetyNotes: "Vérifier qu'il convient à l'âge et au poids de l'enfant." },
    ],
  },
];

export const GARAGE_THINGS = GARAGE.flatMap((r) => r.things);
export const garageThing = (name: string) => GARAGE_THINGS.find((t) => fold(t.name) === fold(name)) ?? null;

/** Words that tell an object's shelf, beyond the garage's own list. */
const WORDS: [GarageThing["category"], RegExp][] = [
  ["festif", /raclette|fondue|cr[eê]pi[eè]re|billig|plancha|gaufr|barbecue|glaci[eè]re|barnum|tente de r[ée]ception|tables? pliantes?|chaises? pliantes?|vaisselle|enceinte|sono|vid[ée]oprojecteur|[ée]cran de projection|guirlande|pop-?corn|fontaine/],
  ["jardinage", /tondeuse|d[ée]broussaill|taille-?haie|tron[cç]onneuse|souffleur|haute pression|k[aä]rcher|scarifi|motobineuse|broyeur|brouette|s[ée]cateur|cisaille|[ée]chenilloir|r[aâ]teau|b[eê]che|pelle|arrosoir|tuyau|pulv[ée]risateur|jardin/],
  ["menage", /aspirateur(?! d'atelier)|shampouineuse|vapeur|vitres|repass|d[ée]froisseur|machine [àa] coudre|d[ée]shumidificateur|radiateur|ventilateur|nettoy/],
  ["bricolage", /perceuse|visseuse|perforateur|scie|ponceuse|meuleuse|d[ée]fonceuse|d[ée]capeur|colle|agrafeuse|niveau|escabeau|[ée]chelle|serre-?joint|[ée]tau|cl[ée]s?\b|douille|tournevis|marteau|pince|multim[eè]tre|d[ée]tecteur|rallonge|projecteur de chantier|compresseur|carrel|malaxeur|peinture|papier peint|diable|sangle|outil|atelier/],
];

/** The Prêtothèque shelf a name points to (« ponceuse » → bricolage), or null when it doesn't say. */
export function guessCategory(name: string): GarageThing["category"] | null {
  const known = garageThing(name);
  if (known) return known.category;
  const f = fold(name);
  return WORDS.find(([, re]) => re.test(f))?.[0] ?? null;
}
