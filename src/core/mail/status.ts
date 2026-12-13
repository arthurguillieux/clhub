import { getMailClient } from "./client";

/**
 * What became of the last mails sent (the sending service keeps the latest hundred in one page), by
 * mail id. `null` when the club may not read it: a key made only for sending, or no key at all.
 */
export async function mailEvents(): Promise<Map<string, string> | null> {
  if (!process.env.RESEND_API_KEY) return null;
  try {
    const { data, error } = await getMailClient().emails.list({ limit: 100 });
    if (error || !data) {
      console.warn("[mail] état des mails illisible :", error?.name);
      return null;
    }
    return new Map(data.data.map((m) => [m.id, m.last_event]));
  } catch (error) {
    console.warn("[mail] état des mails illisible", error);
    return null;
  }
}
