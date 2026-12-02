import type { ReactElement } from "react";
import { getMailClient, requireMailFrom } from "./client";

/**
 * Without RESEND_API_KEY, dev mode logs instead of throwing — lets the whole
 * auth/invitation flow be exercised locally before anyone sets up Resend.
 * Production has no such fallback: a misconfigured deployment should fail loudly.
 */
/**
 * Where a reply goes. A mail about a person (an invitation, a potluck) answers to that person; any
 * other to MAIL_REPLY_TO (the admins' own box) when set. Without either, replies go to MAIL_FROM.
 */
function replyAddress(replyTo: string | null | undefined): string | undefined {
  // Forgiving about how the .env line was typed: quotes, « Nom <adresse> ».
  const raw = (replyTo ?? process.env.MAIL_REPLY_TO ?? "").trim().replace(/^["']|["']$/g, "").trim();
  if (!raw) return undefined;
  const address = (/<([^<>]+)>/.exec(raw)?.[1] ?? raw).trim();
  if (/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(address)) return address;
  console.warn("[mail] adresse de réponse illisible, ignorée (vérifie MAIL_REPLY_TO dans le .env)");
  return undefined;
}

export async function sendMail({
  to,
  subject,
  react,
  devFallbackMessage,
  replyTo,
}: {
  to: string;
  subject: string;
  react: ReactElement;
  devFallbackMessage: string;
  /** The person a reply should reach (the inviter, the organizer); the admins' box otherwise. */
  replyTo?: string | null;
}): Promise<void> {
  if (!process.env.RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing required environment variable: RESEND_API_KEY");
    }
    console.log(`[dev mail] ${devFallbackMessage}`);
    return;
  }

  const { error } = await getMailClient().emails.send({
    from: requireMailFrom(),
    to,
    subject,
    react,
    replyTo: replyAddress(replyTo),
  });
  if (error) {
    throw new Error(`Failed to send mail: ${error.message}`);
  }
}
