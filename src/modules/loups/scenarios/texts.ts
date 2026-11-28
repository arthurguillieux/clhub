/**
 * The texts the meneur reads aloud (prologue, nights, wake-ups, rooms, events, endings): the file that
 * comes with the scenario, replaced by an imported one, retouched by hand. Pure: parsing, the
 * variables from the journal, the variants that apply, the import summary.
 */
import { momentOf, type State } from "./engine";
import defaults from "./textes_antarctica.json";

export interface ReadText {
  id: string;
  /** Where it belongs (« 3. La nuit… »): V0.4's `section`, V0.3's `partie`. */
  partie: string;
  titre: string;
  quand: string;
  texte: string;
  /** What the meneur does in the base at that moment (« Écran : plan, hall dans le noir »), in order. */
  gestes?: string[];
  /** What the meneur asks the room (« Que faites-vous ? »). */
  questions?: string[];
  /** V0.4: the room's choices, and the text each one opens (« Essayer la porte Β » → I1-07). */
  carrefour?: { choix: string; vers: string }[];
  /** V0.4: what comes next (« I1-04 (retour au carrefour) », « N-02 la nuit 1, sinon N-03 »). */
  ensuite?: string | null;
  /** V0.4: « nouveau », « repris », or « à reprendre » (written before the 28/11 rules). */
  statut?: string;
}

/** The narrative menu (V0.4, R-04): texts read in order, the parts' days (a night then a day), the endings. */
export type MenuEntry = {
  titre: string;
  textes?: string[];
  journees?: { nuit: string[]; jour: string[] };
  journees_au_depart?: number;
  ajouter_une_journee?: boolean;
  choix?: { titre: string; texte: string }[];
};

export interface TextFile {
  scenario?: string;
  version?: string;
  date?: string;
  conventions?: unknown;
  textes: ReadText[];
  menu?: MenuEntry[];
  /** Texts out of the thread, at hand at any moment (places, searches, password, Marga, faults). */
  bibliotheque?: Record<string, string[]>;
  /** What the scenario puts in the station (hiding places, objects, roles, passwords, the inventory rule). */
  station?: {
    cachettes?: { piece: string; geste: string; contenu: string; objet: string | null; texte: string }[];
    mots_de_passe?: { terminal: string; mot_de_passe: string; accepter_aussi?: string[]; indice?: string; aides?: string[]; partie_2?: string; textes?: string[] }[];
    inventaire?: string;
  };
}

/** A text as read from a file, V0.3 or V0.4. */
function normalize(t: Record<string, unknown>): ReadText {
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined);
  const carrefour = Array.isArray(t.carrefour)
    ? (t.carrefour as Record<string, unknown>[]).filter((c) => typeof c?.choix === "string" && typeof c?.vers === "string").map((c) => ({ choix: c.choix as string, vers: c.vers as string }))
    : undefined;
  return {
    id: String(t.id).trim(),
    partie: String(t.section ?? t.partie ?? ""),
    titre: String(t.titre ?? ""),
    quand: String(t.quand ?? ""),
    texte: String(t.texte ?? ""),
    gestes: list(t.gestes),
    questions: list(t.questions),
    carrefour: carrefour?.length ? carrefour : undefined,
    ensuite: typeof t.ensuite === "string" ? t.ensuite : null,
    statut: typeof t.statut === "string" ? t.statut : undefined,
  };
}

const raw = defaults as unknown as Record<string, unknown>;
export const DEFAULT_TEXTS: TextFile = {
  scenario: raw.scenario as string | undefined,
  version: raw.version as string | undefined,
  date: raw.date as string | undefined,
  conventions: raw.conventions,
  textes: (raw.textes as Record<string, unknown>[]).map(normalize),
  menu: raw.menu as MenuEntry[] | undefined,
  bibliotheque: raw.bibliotheque as Record<string, string[]> | undefined,
  station: raw.station as TextFile["station"],
};

/** The file in force: the imported one (or the scenario's), with the hand edits on top. */
export function resolveTexts(imported: TextFile | undefined, edited: Record<string, string> | undefined): ReadText[] {
  const base = (imported ?? DEFAULT_TEXTS).textes;
  return base.map((t) => (edited?.[t.id] !== undefined ? { ...t, texte: edited[t.id]! } : t));
}

/** What an import changes, said before it replaces anything. */
export function importSummary(before: ReadText[], after: ReadText[]): { added: string[]; changed: string[]; removed: string[] } {
  const old = new Map(before.map((t) => [t.id, t]));
  const next = new Map(after.map((t) => [t.id, t]));
  return {
    added: after.filter((t) => !old.has(t.id)).map((t) => t.id),
    changed: after.filter((t) => old.has(t.id) && JSON.stringify(old.get(t.id)) !== JSON.stringify(t)).map((t) => t.id),
    removed: before.filter((t) => !next.has(t.id)).map((t) => t.id),
  };
}

/** Reads an imported JSON file: the texts, or why it isn't one. */
export function parseTextFile(raw: string): { ok: true; file: TextFile } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Ce fichier n'est pas du JSON lisible." };
  }
  const textes = (data as { textes?: unknown })?.textes;
  if (!Array.isArray(textes) || textes.length === 0) return { ok: false, error: "Le fichier ne contient pas de liste « textes »." };
  const clean: ReadText[] = [];
  for (const t of textes as Record<string, unknown>[]) {
    if (typeof t?.id !== "string" || typeof t.texte !== "string") return { ok: false, error: "Un texte n'a pas d'« id » ou de « texte »." };
    clean.push(normalize(t));
  }
  if (new Set(clean.map((t) => t.id)).size !== clean.length) return { ok: false, error: "Deux textes ont le même identifiant." };
  const d = data as Record<string, unknown>;
  return {
    ok: true,
    file: { scenario: d.scenario as string | undefined, version: d.version as string | undefined, date: d.date as string | undefined, conventions: d.conventions, textes: clean, menu: d.menu as MenuEntry[] | undefined, bibliotheque: d.bibliotheque as Record<string, string[]> | undefined, station: d.station as TextFile["station"] },
  };
}

// ───────── Reading ─────────

export type Block = { kind: "read" | "stage" | "variant"; label?: string; text: string };

const STAGE_MARKS = ["🎹", "💡", "🔊", "🖥️"];

/** The text cut in paragraphs: what's read, the stage directions, the variants (with their heading). */
export function blocks(texte: string): Block[] {
  return texte
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p): Block => {
      const variant = p.match(/^\*((?:Si|Variante)\b[^*]*?)\s*:\s*\*\s*([\s\S]*)$/);
      if (variant) return { kind: "variant", label: variant[1]!.trim(), text: variant[2]!.trim() };
      if (STAGE_MARKS.some((m) => p.startsWith(m)) || /^\*[^*][\s\S]*\*$/.test(p)) return { kind: "stage", text: p.replace(/^\*([\s\S]*)\*$/, "$1") };
      return { kind: "read", text: p };
    });
}

/** Which variant applies; null when the console can't tell (they're all shown). */
export function pickVariant(id: string, labels: string[], ctx: { night: number; targetInfected?: boolean | null; volunteers?: boolean | null; badge?: boolean | null }): string | null {
  if (id === "J-14" && ctx.targetInfected !== null && ctx.targetInfected !== undefined) {
    return labels.find((l) => (ctx.targetInfected ? /contamin/i.test(l) : /saine/i.test(l))) ?? null;
  }
  if (id === "I1-07" && ctx.badge !== null && ctx.badge !== undefined) return labels.find((l) => (ctx.badge ? /a le badge/i.test(l) : /pas de badge/i.test(l))) ?? null;
  if (id === "I1-09" && ctx.volunteers === false) return labels.find((l) => /personne/i.test(l)) ?? null;
  return null;
}

/** Splits a paragraph into plain text, {variables} (replaced when known) and [the meneur's choices]. */
export function inline(text: string, vars: Record<string, string | null>): { text: string; kind: "plain" | "var" | "unknown" | "choice" | "bold" }[] {
  const out: { text: string; kind: "plain" | "var" | "unknown" | "choice" | "bold" }[] = [];
  const re = /\{([^}]+)\}|\[([^\]]+)\]|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), kind: "plain" });
    if (m[1] !== undefined) {
      const value = vars[m[1]];
      out.push(value ? { text: value, kind: "var" } : { text: m[0], kind: "unknown" });
    } else if (m[2] !== undefined) out.push({ text: m[0], kind: "choice" });
    else out.push({ text: m[3]!, kind: "bold" });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), kind: "plain" });
  return out.map((p) => (p.kind === "plain" ? { ...p, text: p.text.replace(/\*([^*]+)\*/g, "$1") } : p));
}

// ───────── The right text at the right moment ─────────

/** The {variables} of the texts, from the journal; null when unknown (the {variable} stays visible). */
export function textVars(s: State, id?: string): Record<string, string | null> {
  const name = (pid: string | null | undefined) => (pid ? (s.players.find((p) => p.id === pid)?.name ?? null) : null);
  const night = s.phase === "night";
  const holderOf = (item: string) => name(s.items[item]?.holder);
  // A holder who died at this moment: J-08 calls them {victime}, and what they carried {objet}.
  const deadHolder = deadHolders(s)[0];
  const objectName = (item: string | undefined) => (item === "vie" || item === "mort" ? "la trousse de secours" : item === "pistolet" ? "le pistolet de détresse" : item === "cle" ? "la clé du PC sécurité" : null);
  const porteur = id === "N-04" ? holderOf("cle") : id === "N-08" ? holderOf("vie") : id === "J-14" ? holderOf("pistolet") : (holderOf("cle") ?? holderOf("vie") ?? holderOf("pistolet"));
  const past = s.past[0];
  return {
    victime: id === "J-08" && deadHolder ? name(deadHolder.holder) : night ? name(s.tonight.victim) : name(s.announced[0]),
    victime2: night ? name(s.tonight.death) : name(s.announced[1]),
    exilé: name(s.lastExile?.player),
    chef: name(s.chief ?? (s.chiefToConfirm ? s.chiefB1 : s.formerChief)),
    chef_b1: name(s.chiefB1),
    porteur,
    objet: id === "J-08" && deadHolder ? objectName(deadHolder.id) : objectName(s.foundToday.find((x) => ["pistolet", "trousse", "cle"].includes(x)) === "trousse" ? "vie" : s.foundToday.find((x) => ["pistolet", "cle"].includes(x))),
    tireur: name(s.lastShot?.shooter),
    cible: name(s.lastShot?.target),
    enfermé: name(night ? s.tonight.panic : s.panicNext),
    quarantaine1: name(s.quarantine[0]),
    quarantaine2: name(s.quarantine[1]),
    morts_b1: past ? past.players.filter((p) => p.status !== "alive").map((p) => name(p.id)).filter(Boolean).join(", ") || null : null,
  };
}

/** Who died just now: at this moment, or last night when it's the morning after. */
const diedNow = (s: State, at: string | null) => !!at && (at === momentOf(s) || (s.phase === "day" && at === `Boucle ${s.loop} · Nuit ${s.round}`));

/** Objects still in use whose holder just died: they hand them over, in front of everyone (J-08). */
export function deadHolders(s: State): { id: string; holder: string }[] {
  return Object.entries(s.items)
    .filter(([, i]) => !i.used && i.holder && s.players.some((p) => p.id === i.holder && p.status !== "alive" && diedNow(s, p.diedAt)))
    .map(([id, i]) => ({ id, holder: i.holder! }));
}

/** The night 1 version of NUIT-13: from « La bête a besoin d'une meute » on. */
export function fromPhrase(texte: string, phrase: string): string {
  const i = texte.indexOf(phrase);
  return i < 0 ? texte : texte.slice(texte.lastIndexOf("\n\n", i) + (texte.lastIndexOf("\n\n", i) < 0 ? 0 : 2));
}

/**
 * FAILLE-01's variant for the latest fault: never the same twice in the evening, all of them used
 * before starting again; a to d first in loop 1, e and f first in loop 2. Replayed from the faults
 * already triggered, so it never depends on the phone.
 */
export function faultVariant(labels: string[], faults: { at: string }[]): string | null {
  if (labels.length === 0 || faults.length === 0) return null;
  const late = (l: string) => /variante [ef]\b/i.test(l);
  let used: string[] = [];
  let pick: string | null = null;
  for (const f of faults) {
    if (used.length >= labels.length) used = [];
    const loop = Number(f.at.match(/Boucle (\d+)/)?.[1] ?? 1);
    const free = labels.filter((l) => !used.includes(l));
    const preferred = free.filter((l) => (loop >= 2 ? late(l) : !late(l)));
    pick = (preferred[0] ?? free[0])!;
    used.push(pick);
  }
  return pick;
}
