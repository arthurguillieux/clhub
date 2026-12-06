import webpush from "web-push";
import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { appSecret, member, pushSubscription, type Notification } from "@/core/db/schema";
import { describeNotification, notificationHref } from "./describe";

/**
 * Notifications on the phone (Web Push): when the club creates a notification for a member, the
 * devices they turned on get it too — unless they turned that kind off. The in-app notification
 * (« Pour toi ») is always there; this is only the extra tap on the shoulder.
 *
 * The VAPID key pair that signs them is made by the app on first use and kept in `app_secret`:
 * nothing to copy into the NAS's .env.
 */

export { PUSH_CATEGORIES, pushCategoryOf, wantsPush, type PushCategory } from "./push-categories";
import { pushCategoryOf, wantsPush } from "./push-categories";

/** Where tapping it leads when the notification itself doesn't say. */
function fallbackHref(kind: string): string {
  if (kind.startsWith("booking.")) return "/pretotheque/mine";
  if (kind.startsWith("help.")) return "/pretotheque/coup-de-main";
  if (kind.startsWith("don.")) return "/dons";
  return "/";
}

let vapid: { publicKey: string; privateKey: string } | null = null;

async function keys(): Promise<{ publicKey: string; privateKey: string }> {
  if (vapid) return vapid;
  const read = async () => {
    const rows = await db.select().from(appSecret).where(eq(appSecret.key, "vapid"));
    return rows[0] ? (JSON.parse(rows[0].value) as { publicKey: string; privateKey: string }) : null;
  };
  let pair = await read();
  if (!pair) {
    // Two first uses at once: one insert wins, both read the same pair back.
    await db.insert(appSecret).values({ key: "vapid", value: JSON.stringify(webpush.generateVAPIDKeys()) }).onConflictDoNothing();
    pair = await read();
  }
  if (!pair) throw new Error("No VAPID keys");
  vapid = pair;
  return pair;
}

/** The public half, for the browser to subscribe with. */
export async function vapidPublicKey(): Promise<string> {
  return (await keys()).publicKey;
}

function subject(): string {
  const from = process.env.MAIL_FROM?.match(/[^<\s]+@[^>\s]+/)?.[0];
  return from ? `mailto:${from}` : (process.env.APP_URL ?? "https://clhub.puzzpok.fr");
}

export async function saveSubscription(memberId: string, sub: { endpoint: string; p256dh: string; auth: string }, device: string | null): Promise<void> {
  await db
    .insert(pushSubscription)
    .values({ memberId, endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, device })
    .onConflictDoUpdate({ target: pushSubscription.endpoint, set: { memberId, p256dh: sub.p256dh, auth: sub.auth, device } });
}

export async function deleteSubscription(memberId: string, endpoint: string): Promise<void> {
  const rows = await db.select({ memberId: pushSubscription.memberId }).from(pushSubscription).where(eq(pushSubscription.endpoint, endpoint));
  if (rows[0]?.memberId === memberId) await db.delete(pushSubscription).where(eq(pushSubscription.endpoint, endpoint));
}

export async function countDevices(memberId: string): Promise<number> {
  return (await db.select({ id: pushSubscription.id }).from(pushSubscription).where(eq(pushSubscription.memberId, memberId))).length;
}

/** Sends to every device of the member; a device the push service no longer knows is forgotten. */
async function sendToMember(memberId: string, message: { title: string; body: string; url: string; tag?: string }): Promise<number> {
  const subs = await db.select().from(pushSubscription).where(eq(pushSubscription.memberId, memberId));
  if (subs.length === 0) return 0;
  const { publicKey, privateKey } = await keys();
  let delivered = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), {
          vapidDetails: { subject: subject(), publicKey, privateKey },
          TTL: 60 * 60 * 24,
          urgency: "normal",
        });
        delivered++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await db.delete(pushSubscription).where(eq(pushSubscription.id, s.id));
        else console.warn(`[push] ${new URL(s.endpoint).hostname} : ${status ?? "injoignable"}`);
      }
    }),
  );
  return delivered;
}

/** The phone's echo of an in-app notification, if its category goes to the phone and the member wants it. */
export async function pushNotification(n: Notification): Promise<void> {
  const category = pushCategoryOf(n.kind);
  if (!category) return;
  const [m] = await db.select({ prefs: member.notifPrefs }).from(member).where(eq(member.id, n.memberId));
  if (!m || !wantsPush(m.prefs, category)) return;
  await sendToMember(n.memberId, { title: "LE CLHUB", body: describeNotification(n), url: notificationHref(n) ?? fallbackHref(n.kind), tag: n.id });
}

/** « M'envoyer une notification d'essai » : how many devices got it. */
export async function sendTestPush(memberId: string): Promise<number> {
  return sendToMember(memberId, { title: "LE CLHUB", body: "Super, tes notifs sont activées !", url: "/settings/notifications" });
}
