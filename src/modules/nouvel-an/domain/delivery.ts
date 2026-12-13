/** What became of a guest's invitation, told to the organizers one by one. Pure. */

export type Delivery = { state: "arrived" | "left" | "other" | "failed"; words: string; detail: string };

export interface Sent {
  invitedBy: string | null;
  mailError: string | null;
  /** The sending service's last word on the mail; null when unknown. */
  event: string | null;
  /** Their page was opened, on that day (« 13 déc. »). */
  opened?: string | null;
}

/** Null: nothing was ever sent to them. */
export function deliveryOf(s: Sent & { invited: boolean }): Delivery | null {
  if (s.opened) return { state: "arrived", words: "a ouvert 👀", detail: `Page ouverte le ${s.opened}` };
  if (s.mailError) return { state: "failed", words: "pas parti", detail: s.mailError };
  if (!s.invited) return null;
  if (s.invitedBy === "notif") return { state: "other", words: "notification", detail: "Pas de mail : ses mails du Nouvel an sont coupés dans ses paramètres" };
  if (s.invitedBy === "whatsapp") return { state: "other", words: "WhatsApp", detail: "Message préparé par toi ou un autre organisateur" };
  if (s.invitedBy === "link") return { state: "other", words: "lien copié", detail: "À envoyer toi-même" };
  switch (s.event) {
    case "delivered":
    case "opened":
    case "clicked":
      return { state: "arrived", words: "arrivé ✓", detail: "Dans sa boîte (ou ses indésirables)" };
    case "bounced":
    case "failed":
    case "suppressed":
      return { state: "failed", words: "refusé", detail: "Sa boîte a refusé le mail : vérifie l'adresse, ou envoie-lui son lien" };
    case "complained":
      return { state: "failed", words: "mis en spam", detail: "Classé comme indésirable : envoie-lui plutôt son lien" };
    case "delivery_delayed":
      return { state: "left", words: "en attente", detail: "Sa boîte ne répond pas encore, l'envoi sera retenté" };
    default:
      return { state: "left", words: "parti", detail: "Parti, arrivée pas encore confirmée" };
  }
}
