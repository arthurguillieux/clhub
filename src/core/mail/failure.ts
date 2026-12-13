/** A mail the sending service refused, with why, in words a member can read. */
export class MailError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "MailError";
  }
}

/** Why a mail didn't leave, as a short clause: « la limite de mails du jour est atteinte ». */
export function whyNotSent(error: unknown): string {
  const code = error instanceof MailError ? error.code : "";
  if (code === "daily_quota_exceeded") return "la limite de mails du jour est atteinte, réessaie demain";
  if (code === "monthly_quota_exceeded") return "la limite de mails du mois est atteinte";
  if (code === "rate_limit_exceeded") return "trop de mails d'un coup, réessaie dans une minute";
  if (code === "validation_error" || code === "invalid_parameter" || code === "invalid_to_address") return "l'adresse a été refusée, vérifie-la";
  if (/api_key|invalid_from|invalid_access/.test(code)) return "l'envoi de mails du CLHUB est mal réglé";
  return "le service d'envoi n'a pas répondu comme prévu";
}
