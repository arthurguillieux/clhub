/** Who lives where: one house per household, or per person for those who prefer it. Pure. */

export interface Roof {
  id: string;
  members: string[];
}

/**
 * The homes of the village, in the order the members joined the club: nobody's plot moves when someone
 * else arrives. `members` comes in that order.
 */
export function roofs(members: { id: string; householdId: string | null; ownHouse: boolean }[]): Roof[] {
  const out: Roof[] = [];
  for (const m of members) {
    const shared = m.householdId && !m.ownHouse ? out.find((r) => r.id === m.householdId) : undefined;
    if (shared) shared.members.push(m.id);
    else out.push({ id: m.householdId && !m.ownHouse ? m.householdId : m.id, members: [m.id] });
  }
  return out;
}

/** A child lives with the first of their parents who has a house, once only. */
export const roofOfChild = (all: Roof[], parents: string[]): Roof | undefined => all.find((r) => r.members.includes(parents[0] ?? "")) ?? all.find((r) => r.members.some((m) => parents.includes(m)));

/** Podiums of each game, one place per member: their best score. `low`: the smallest wins. Ties share nothing, the first to do it stays ahead. */
export function podium(scores: { memberId: string; best: number; at: number }[], low: boolean): { memberId: string; rank: number }[] {
  return [...scores]
    .sort((a, b) => (low ? a.best - b.best : b.best - a.best) || a.at - b.at)
    .slice(0, 3)
    .map((s, i) => ({ memberId: s.memberId, rank: i + 1 }));
}

/** « Léa et Sam », « Léa, Sam et Noé ». */
export const householdLabel = (names: string[]) => (names.length <= 2 ? names.join(" et ") : `${names.slice(0, -1).join(", ")} et ${names.at(-1)}`);
