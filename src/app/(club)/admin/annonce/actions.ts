"use server";

import { z } from "zod";
import { requireAdmin } from "@/core/auth/admin";
import { createNotification } from "@/core/notifications";
import { sendAnnouncementTo, startAnnouncement, type Announcement, type Channel } from "@/modules/announcements/send";
import { saveAnnouncementImage } from "@/core/storage/announcementImage";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v ? v : null));

const schema = z.object({
  channel: z.enum(["mail", "notif", "both"]),
  subject: optional(150),
  heading: optional(150),
  body: z.string().trim().min(1, "Écris le texte.").max(4000),
  path: optional(200).refine((v) => v === null || /^\/[^\s]*$/.test(v), "Le lien est une page du site, qui commence par « / » (par exemple /recos)."),
  cta: optional(60),
});

export type AnnounceState = { status: "idle" } | { status: "error"; message: string } | { status: "tested"; channel: Channel; email: string } | { status: "started"; recipients: number; channel: Channel };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function read(formData: FormData): { a: Announcement; channel: Channel; memberIds: string[] | null } | string {
  const parsed = schema.safeParse(Object.fromEntries(["channel", "subject", "heading", "body", "path", "cta"].map((k) => [k, String(formData.get(k) ?? "")])));
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Formulaire invalide.";
  const { channel, subject, heading, body, path, cta } = parsed.data;
  // A mail needs its subject and title; a notification alone is just the text.
  if (channel !== "notif" && !subject) return "Écris l'objet du mail.";
  if (channel !== "notif" && !heading) return "Écris le titre du mail.";
  if (channel !== "notif" && path && !cta) return "Écris aussi le texte du bouton qui mène au lien.";
  const chosen = formData.get("to") === "some" ? formData.getAll("member").filter((v): v is string => typeof v === "string" && UUID.test(v)) : null;
  return { a: { subject: subject ?? "", heading: heading ?? "", body, path, cta }, channel, memberIds: chosen };
}

/** « M'envoyer un essai » or « Envoyer », depending on the button pressed. Admin only. */
export async function announceAction(_prev: AnnounceState, formData: FormData): Promise<AnnounceState> {
  const session = await requireAdmin();
  const r = read(formData);
  if (typeof r === "string") return { status: "error", message: r };
  try {
    // The picture, if any (the page already made it small): only for the mail.
    const file = formData.get("image");
    if (r.channel !== "notif" && file instanceof File && file.size > 0) {
      if (file.size > 4_000_000) return { status: "error", message: "L'image est trop lourde : choisis-en une plus petite." };
      try {
        r.a.image = await saveAnnouncementImage(Buffer.from(await file.arrayBuffer()));
      } catch {
        return { status: "error", message: "Je n'arrive pas à lire cette image : essaie une capture en PNG ou JPEG." };
      }
    }
    if (formData.get("mode") === "all") {
      if (r.memberIds && r.memberIds.length === 0) return { status: "error", message: "Coche au moins un membre." };
      const recipients = await startAnnouncement(r.a, session.member.id, r.channel, r.memberIds);
      if (recipients === null) return { status: "error", message: "Une annonce est déjà en train de partir. Attends sa notification sur l'accueil." };
      return { status: "started", recipients, channel: r.channel };
    }
    // The test, to oneself only, by the same way(s) it would go.
    if (r.channel !== "mail") {
      await createNotification({ memberId: session.member.id, kind: "club.announcement", payload: { text: (r.channel === "notif" ? r.a.body : r.a.heading).slice(0, 240), path: r.a.path } });
    }
    if (r.channel !== "notif") await sendAnnouncementTo(session.user.email, r.a);
    return { status: "tested", channel: r.channel, email: session.user.email };
  } catch (error) {
    console.error("Announcement failed", error);
    return { status: "error", message: "L'envoi a échoué. Réessaie dans un moment." };
  }
}
