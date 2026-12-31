/** The kinds of phone notifications a member can turn off — pure, for the settings page and the sender alike. */

export interface PushCategory {
  key: string;
  label: string;
  description: string;
}

export const PUSH_CATEGORIES: PushCategory[] = [
  { key: "annonces", label: "Les annonces du club", description: "Un mot des admins à tout le club, ou à quelques-uns." },
  { key: "invitations", label: "Les invitations", description: "On t'invite à un potluck, à préparer un anniversaire, à un nouvel an, ou on te confie une lettre au Père Noël." },
  { key: "prets", label: "Prêts et dons", description: "Une demande de prêt sur ton objet ou ton livre, sa réponse, un rappel de retour, quelqu'un intéressé par ton don." },
  { key: "recos", label: "Les recos", description: "Quelqu'un recommande la même chose que toi, commente une reco que tu suis, un livre de ta liste arrive chez quelqu'un du club, ou ton import Babelio est fini." },
  { key: "evenements", label: "Tes évènements", description: "La veille d'un potluck, les relances, le cadeau choisi ou acheté, les nouvelles d'un nouvel an." },
  { key: "jeux", label: "La borne d'arcade", description: "Quelqu'un vient de battre ton record du club sur un jeu de la borne." },
  { key: "village", label: "Le village", description: "Un coffre t'attend devant ta maison, quelqu'un a laissé un mot chez toi ou sous un de tes cadres, ou déposé une lumière pour toi, ou c'est bientôt minuit le soir du Nouvel An." },
  { key: "duels", label: "Les duels", description: "Un défi qu'on te lance, une invitation à une table de Perudo ou à une bataille d'eau, ou c'est à toi de jouer dans un duel de l'arène." },
];

/** Which category a notification belongs to, or null when it doesn't go to the phone (écussons…). */
export function pushCategoryOf(kind: string): string | null {
  if (kind === "club.announcement") return "annonces";
  if (kind.startsWith("duel.") || kind.startsWith("perudo.") || kind.startsWith("plouf.")) return "duels";
  if (kind.endsWith(".invited") || kind === "lettre.entrusted") return "invitations";
  if (kind.startsWith("booking.") || kind.startsWith("help.") || kind.startsWith("don.") || kind === "library.ask") return "prets";
  if (kind.startsWith("reco.") || kind.startsWith("library.")) return "recos";
  if (kind.startsWith("meal.") || kind.startsWith("nye.") || kind.startsWith("birthday.") || kind.startsWith("lettre.") || kind === "jeux.bring") return "evenements";
  if (kind === "village.wave") return null; // a wave never rings the phone
  if (kind.startsWith("village.")) return "village";
  if (kind === "arcade.dethroned") return "jeux";
  return null;
}

/** Opt-out, like the mails: absent means yes. Stored next to the mail choices as `push_<key>`. */
export function wantsPush(notifPrefs: unknown, key: string): boolean {
  if (typeof notifPrefs !== "object" || notifPrefs === null) return true;
  return (notifPrefs as Record<string, unknown>)[`push_${key}`] !== false;
}

