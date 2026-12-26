/**
 * The club in four verbs (Arthur, 13/12/2026; « Manger » went: recipes are shared, potlucks are a way
 * of getting together): Partager, Se retrouver, Jouer, Célébrer. Each
 * pole has its colour and its page; its modules (the Prêtothèque, the potlucks…) share its colour
 * and keep their own icon. Listed once here for the phone's bar, the header, the home page and
 * each page's title.
 */
export type PoleId = "partager" | "retrouver" | "jouer" | "celebrer";
export type SectionId = "pretotheque" | "dons" | "recos" | "bibliotheque" | "repas" | "recettes" | "agenda" | "caisse" | "jeux" | "santa" | "lettre" | "anniversaire" | "nouvelan";

export interface Pole {
  id: PoleId;
  /** The verb, as on the bar. */
  name: string;
  href: string;
  /** One line under the verb on its page and the home page. */
  tagline: string;
  color: string;
  ink: string;
  icon: SectionId | PoleId;
  /** Shortcuts under the verb in the header's menu, when they aren't simply its modules. */
  links?: { label: string; href: string }[];
}

export interface ClubSection {
  id: SectionId;
  pole: PoleId;
  name: string;
  /** In tight spots and in the feed. */
  short: string;
  /** What it is for, in a few words, on its pole's page. */
  line: string;
  href: string | null;
  live: boolean;
  color: string;
  ink: string;
  /** Activity feed entries tagged with this `section` belong here (the potlucks still log as « menus »). */
  activity: string[];
  /** The one thing people come to do, on its pole's page. */
  action?: { label: string; href: string };
}

export const POLES: Pole[] = [
  { id: "partager", name: "Partager", href: "/partager", tagline: "Prêter et donner ses objets, tenir sa bibliothèque, se recommander des choses, échanger des recettes.", color: "#ff7a29", ink: "#1a0a00", icon: "partager" },
  { id: "retrouver", name: "Se retrouver", href: "/se-retrouver", tagline: "Les potlucks et le nouvel an, et de quoi trouver la date et partager les frais.", color: "#c04dff", ink: "#12001a", icon: "agenda" },
  { id: "jouer", name: "Jouer", href: "/jouer", tagline: "La borne, le salon, l'arène et les outils des soirées.", color: "#ffcc29", ink: "#1a1400", icon: "jeux", links: [
    { label: "Loups-garous", href: "/jeux/loups" },
    { label: "Killer", href: "/jeux/killer" },
    { label: "Dés", href: "/jeux/des" },
    { label: "Scores", href: "/jeux/points" },
    { label: "Combat", href: "/jeux/combat" },
    { label: "Quiz et buzzer", href: "/jeux/quiz" },
    { label: "Arcade", href: "/jeux/arcade" },
    { label: "Salon", href: "/jeux/salon" },
    { label: "Arène", href: "/jeux/arene" },
  ] },
  { id: "celebrer", name: "Célébrer", href: "/celebrer", tagline: "Les cadeaux : les anniversaires en secret, le Secret Santa, la lettre au Père Noël des enfants.", color: "#ff3ec9", ink: "#1a0512", icon: "celebrer" },
];

export const poleById = (id: PoleId) => POLES.find((p) => p.id === id)!;
const tint = (pole: PoleId) => ({ color: poleById(pole).color, ink: poleById(pole).ink });

export const CLUB_SECTIONS: ClubSection[] = [
  { id: "pretotheque", pole: "partager", name: "Prêtothèque", short: "Prêts", line: "Emprunter et prêter du matériel", href: "/pretotheque", live: true, ...tint("partager"), action: { label: "Ajouter un objet", href: "/pretotheque/new" }, activity: ["pretotheque"] },
  { id: "dons", pole: "partager", name: "Cabanes à dons", short: "Dons", line: "Donner, troquer, vendre", href: "/dons", live: true, ...tint("partager"), action: { label: "Proposer un objet", href: "/dons/new" }, activity: ["dons"] },
  { id: "bibliotheque", pole: "partager", name: "La bibliothèque", short: "Biblio", line: "Ce que chacun lit, regarde et joue", href: "/bibliotheque", live: true, ...tint("partager"), action: { label: "Ajouter à ma bibliothèque", href: "/bibliotheque/ajouter" }, activity: ["bibliotheque"] },
  { id: "recos", pole: "partager", name: "Les recos", short: "Recos", line: "Ce que les copains conseillent", href: "/recos", live: true, ...tint("partager"), action: { label: "Recommander quelque chose", href: "/recos/nouvelle" }, activity: ["recos"] },
  { id: "recettes", pole: "partager", name: "Nos recettes", short: "Recettes", line: "Le livre de cuisine du club", href: "/recettes", live: true, ...tint("partager"), action: { label: "Proposer une recette", href: "/recettes/new" }, activity: ["recettes"] },
  { id: "repas", pole: "retrouver", name: "Les potlucks du CLHUB", short: "Potlucks", line: "Qui vient, qui ramène quoi", href: "/repas", live: true, ...tint("retrouver"), action: { label: "Organiser un potluck", href: "/repas/nouveau" }, activity: ["menus", "repas"] },
  { id: "nouvelan", pole: "retrouver", name: "Nouvel an", short: "Nouvel an", line: "Préparer le réveillon à plusieurs", href: "/celebrer/nouvel-an", live: true, ...tint("retrouver"), action: { label: "Préparer un nouvel an", href: "/celebrer/nouvel-an" }, activity: [] },
  { id: "agenda", pole: "retrouver", name: "L'agenda en commun", short: "Agenda", line: "Trouver la date qui va à tous", href: "/agenda", live: true, ...tint("retrouver"), action: { label: "Ajouter un évènement", href: "/agenda/new" }, activity: ["agenda"] },
  { id: "caisse", pole: "retrouver", name: "Caisse commune", short: "Caisse", line: "Qui doit quoi à qui", href: "/caisse", live: true, ...tint("retrouver"), action: { label: "Nouvel évènement", href: "/caisse/new" }, activity: ["caisse"] },
  { id: "jeux", pole: "jouer", name: "Jeux", short: "Jeux", line: "Tous les jeux du club", href: "/jouer", live: true, ...tint("jouer"), activity: ["jeux", "loups", "killer"] },
  { id: "santa", pole: "celebrer", name: "Secret Santa", short: "Secret Santa", line: "Le tirage au sort des cadeaux", href: "/jeux/santa", live: true, ...tint("celebrer"), activity: ["santa"] },
  { id: "anniversaire", pole: "celebrer", name: "Un anniversaire", short: "Anniversaires", line: "Un cadeau préparé en secret", href: "/celebrer/anniversaires", live: true, ...tint("celebrer"), action: { label: "Préparer un anniversaire", href: "/celebrer/anniversaires/nouveau" }, activity: [] },
  { id: "lettre", pole: "celebrer", name: "Ma lettre au Père Noël", short: "Lettre", line: "La liste d'un enfant, pour sa famille", href: "/jeux/lettre", live: true, ...tint("celebrer"), activity: ["lettre"] },
];

export const sectionById = (id: SectionId) => CLUB_SECTIONS.find((s) => s.id === id)!;

/** The module an activity entry belongs to, if any (« club » entries belong to none). */
export const sectionOfActivity = (section: string) => CLUB_SECTIONS.find((s) => s.activity.includes(section)) ?? null;

/** The pole a path belongs to: its own page, or one of its modules' pages. */
export function poleOfPath(pathname: string): PoleId | null {
  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // The New Year kept its address under /celebrer: it is a way of getting together.
  if (under("/celebrer/nouvel-an")) return "retrouver";
  for (const p of POLES) if (under(p.href)) return p.id;
  // The games' pages live under /jeux; the Christmas ones belong to Célébrer.
  if (under("/jeux/santa") || under("/jeux/lettre")) return "celebrer";
  if (under("/jeux")) return "jouer";
  for (const s of CLUB_SECTIONS) if (s.href && under(s.href)) return s.pole;
  return null;
}
