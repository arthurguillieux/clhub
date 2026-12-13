/** Where everyone stands: what each step still misses, and from whom. Pure. */

export type Step = "answer" | "meals" | "bring" | "sleep";

export const STEPS: { id: Step; label: string; todo: string }[] = [
  { id: "answer", label: "Réponse", todo: "dire si tu viens" },
  { id: "meals", label: "Jours et repas", todo: "toucher les repas où tu seras là" },
  { id: "bring", label: "Ce qu'on ramène", todo: "dire ce que tu apportes (ou que tu n'apportes rien)" },
  { id: "sleep", label: "Couchage", todo: "dire où tu dors (ou que tu te débrouilles)" },
];

export interface Standing {
  id: string;
  answer: "pending" | "yes" | "maybe" | "no";
  confirmed: boolean;
  brings: boolean;
  nothing: boolean;
  sleeps: boolean;
}

export interface Follow {
  step: Step;
  total: number;
  missing: string[];
}

/** Those who don't come only count for the answer. A step whose module is off isn't followed. */
export function follow(guests: Standing[], modules: string[]): Follow[] {
  const coming = guests.filter((g) => g.answer === "yes" || g.answer === "maybe");
  const lines: Follow[] = [{ step: "answer", total: guests.length, missing: guests.filter((g) => g.answer === "pending").map((g) => g.id) }];
  lines.push({ step: "meals", total: coming.length, missing: coming.filter((g) => !g.confirmed).map((g) => g.id) });
  if (modules.includes("bring")) lines.push({ step: "bring", total: coming.length, missing: coming.filter((g) => !g.brings && !g.nothing).map((g) => g.id) });
  if (modules.includes("sleep")) lines.push({ step: "sleep", total: coming.length, missing: coming.filter((g) => !g.sleeps).map((g) => g.id) });
  return lines;
}
