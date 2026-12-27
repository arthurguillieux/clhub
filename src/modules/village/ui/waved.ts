import type { Waved } from "../data/waves";

/** What becomes of a « Coucou ! », told to who sent it. */
export const waved = (r: Waved, name: string) =>
  r === "now"
    ? `Coucou envoyé à ${name}`
    : r === "later"
      ? `${name} trouvera ton coucou dans sa cloche`
      : r === "again"
        ? `Tu viens de faire coucou à ${name}. Laisse passer quelques minutes.`
        : `${name} ne peut pas encore recevoir de coucou.`;
export const UNSENT = "Le coucou n'est pas parti. Réessaie.";
