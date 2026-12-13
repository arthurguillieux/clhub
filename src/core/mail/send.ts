import type { ReactElement } from "react";
import { getMailClient, requireMailFrom } from "./client";
import { MailError } from "./failure";

/** Kept with the server's errors, so a refusal can be understood from afar. Never who it was for. */
async function keepTrace(code: string, message: string): Promise<void> {
  try {
    const [{ db }, { serverErrorLog }] = await Promise.all([import("@/core/db/client"), import("@/core/db/schema")]);
    await db.insert(serverErrorLog).values({ path: "mail", routeType: "mail", message: `${code}: ${message.replace(/[^\s@<>"']+@[^\s@<>"']+/g, "<adresse>")}`.slice(0, 500) });
  } catch {
    // the mail has already failed: nothing more to lose
  }
}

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

/** Answers the mail's id at the sending service (null in development). */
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
}): Promise<string | null> {
  if (!process.env.RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing required environment variable: RESEND_API_KEY");
    }
    console.log(`[dev mail] ${devFallbackMessage}`);
    return null;
  }

  const send = () => getMailClient().emails.send({ from: requireMailFrom(), to, subject, react, replyTo: replyAddress(replyTo) });
  let { data, error } = await send();
  // Too many in the same second: it only needs a moment.
  for (let i = 0; i < 2 && error?.name === "rate_limit_exceeded"; i++) {
    await new Promise((r) => setTimeout(r, 1200));
    ({ data, error } = await send());
  }
  if (error) {
    await keepTrace(error.name, error.message);
    throw new MailError(error.name, `Failed to send mail: ${error.message}`);
  }
  return data?.id ?? null;
}
