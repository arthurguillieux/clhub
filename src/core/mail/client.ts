import { Resend } from "resend";

let client: Resend | null = null;

/**
 * Lazily constructed so the app can boot (and /api/health can respond) even
 * before RESEND_API_KEY is configured — only actually sending an email requires it.
 */
export function getMailClient(): Resend {
  if (!client) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("Missing required environment variable: RESEND_API_KEY");
    }
    client = new Resend(apiKey);
  }
  return client;
}

/** The sender's name in the mailboxes: without it, they show the address's local part (« club »). */
export const MAIL_SENDER_NAME = "LE CLHUB";

/** « LE CLHUB <clhub@…> »: MAIL_FROM is the bare address; one that already names its sender is kept as it is. */
export function withSenderName(from: string): string {
  const address = from.trim();
  return address.includes("<") ? address : `${MAIL_SENDER_NAME} <${address}>`;
}

export function requireMailFrom(): string {
  const from = process.env.MAIL_FROM;
  if (!from) {
    throw new Error("Missing required environment variable: MAIL_FROM");
  }
  return withSenderName(from);
}
