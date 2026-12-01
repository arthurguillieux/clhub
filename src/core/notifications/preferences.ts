/**
 * Categories a member can opt out of, by mail only — the in-app
 * notification (flux, cloche) is always created regardless, this only
 * gates the extra step of sending an email on top of it. New email types
 * (e.g. task #9's overdue reminders) register themselves here rather than
 * checking prefs ad hoc at each call site.
 */
export interface NotificationCategory {
  key: string;
  label: string;
  description: string;
}

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  {
    key: "annonces",
    label: "Les annonces du club",
    description: "De temps en temps, un mail pour présenter une nouveauté du CLHUB ou annoncer une soirée.",
  },
  {
    key: "bookingRequest",
    label: "Demande de prêt",
    description:
      "Un mail quand quelqu'un demande à emprunter un de tes objets, avec les liens pour valider ou refuser en un clic.",
  },
  {
    key: "overdueReminder",
    label: "Retard de retour",
    description: "Un mail si un emprunt en cours dépasse sa date de retour prévue.",
  },
  {
    key: "repas",
    label: "Les potlucks",
    description: "Un mail quand tu es invité à un potluck, quand l'organisateur relance, et la veille avec ce que tu ramènes.",
  },
  {
    key: "anniversaire",
    label: "Les anniversaires",
    description: "Un mail quand on t'invite à préparer un anniversaire, quand le cadeau est choisi, et quand il est acheté (avec ta part).",
  },
  {
    key: "nouvelan",
    label: "Le nouvel an",
    description: "Un mail quand on t'invite à un nouvel an, avec la demande de participation et ses rappels. Sans compte, les invités par mail le reçoivent toujours.",
  },
  {
    key: "lettre",
    label: "Lettre au Père Noël",
    description: "Un mail quand quelqu'un réserve un cadeau ou promet une part de cagnotte sur une lettre que tu organises, ou se désiste.",
  },
];

/** Opt-out model: absent or anything but an explicit `false` counts as "wants it". */
export function wantsEmail(notifPrefs: unknown, categoryKey: string): boolean {
  if (typeof notifPrefs !== "object" || notifPrefs === null) return true;
  const value = (notifPrefs as Record<string, unknown>)[categoryKey];
  return value !== false;
}
