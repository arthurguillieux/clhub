/** How a child is called and how old they are. Pure, shared by the server and the pages. */

export type ChildKind = "fille" | "fils" | "";

/** « Léa et Sam », « Léa ». */
const together = (names: string[]) => (names.length <= 2 ? names.join(" et ") : `${names.slice(0, -1).join(", ")} et ${names.at(-1)}`);
const of = (name: string) => (/^[aeiouyhàâäéèêëîïôöùûü]/i.test(name) ? `d'${name}` : `de ${name}`);

/** Their first name, or « Le fils de Léa et Sam » when the parents left it empty. */
export function childName(child: { name: string; kind: string }, parents: string[]): string {
  if (child.name) return child.name;
  const who = child.kind === "fille" ? "La fille" : child.kind === "fils" ? "Le fils" : "L'enfant";
  return parents.length ? `${who} ${of(together(parents))}` : who;
}

/** Whole months since the birth, or null when unknown. */
export function ageInMonths(bornOn: string | null, today: string): number | null {
  if (!bornOn) return null;
  const [y, m, d] = bornOn.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  return Math.max(0, (ty - y) * 12 + (tm - m) - (td < d ? 1 : 0));
}

/** « 5 ans », « 7 mois », « moins d'un mois ». */
export function ageLabel(bornOn: string | null, today: string): string | null {
  const months = ageInMonths(bornOn, today);
  if (months === null) return null;
  if (months < 1) return "moins d'un mois";
  if (months < 24) return `${months} mois`;
  return `${Math.floor(months / 12)} ans`;
}

/** Too small for the shopping list: the calculator leaves them out. */
export const isBaby = (bornOn: string | null, today: string): boolean => (ageInMonths(bornOn, today) ?? 99) < 12;
/** From three years old, or when nobody has said their age: they walk about the village and go and play by themselves. */
export const goesAlone = (bornOn: string | null, today: string): boolean => (ageInMonths(bornOn, today) ?? 99) >= 36;
