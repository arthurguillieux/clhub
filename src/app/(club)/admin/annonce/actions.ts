"use server";

import { z } from "zod";
import { requireAdmin } from "@/core/auth/admin";
import { sendAnnouncementTo, startAnnouncementToAll, type Announcement } from "@/modules/announcements/send";

const schema = z.object({
  subject: z.string().trim().min(1, "Écris l'objet du mail.").max(150),
  heading: z.string().trim().min(1, "Écris le titre.").max(150),
  body: z.string().trim().min(1, "Écris le texte.").max(4000),
  path: z
    .string()
    .trim()
    .max(200)
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^\/[^\s]*$/.test(v), "Le lien est une page du site, qui commence par « / » (par exemple /recos)."),
  cta: z
    .string()
    .trim()
    .max(60)
    .transform((v) => (v ? v : null)),
});

export type AnnounceState = { status: "idle" } | { status: "error"; message: string } | { status: "tested"; email: string } | { status: "started"; recipients: number };

function read(formData: FormData): Announcement | string {
  const parsed = schema.safeParse(Object.fromEntries(["subject", "heading", "body", "path", "cta"].map((k) => [k, String(formData.get(k) ?? "")])));
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Formulaire invalide.";
  if (parsed.data.path && !parsed.data.cta) return "Écris aussi le texte du bouton qui mène au lien.";
  return parsed.data;
}

/** « M'envoyer un essai » or « Envoyer à tous », depending on the button pressed. Admin only. */
export async function announceAction(_prev: AnnounceState, formData: FormData): Promise<AnnounceState> {
  const session = await requireAdmin();
  const a = read(formData);
  if (typeof a === "string") return { status: "error", message: a };
  try {
    if (formData.get("mode") === "all") {
      const recipients = await startAnnouncementToAll(a, session.member.id);
      if (recipients === null) return { status: "error", message: "Une annonce est déjà en train de partir. Attends sa notification sur l'accueil." };
      return { status: "started", recipients };
    }
    await sendAnnouncementTo(session.user.email, a);
    return { status: "tested", email: session.user.email };
  } catch (error) {
    console.error("Announcement failed", error);
    return { status: "error", message: "L'envoi a échoué. Réessaie dans un moment." };
  }
}
