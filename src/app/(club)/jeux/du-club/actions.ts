"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { logActivity } from "@/core/activity";
import { createNotification } from "@/core/notifications";
import { allow } from "@/core/net/rateLimit";
import { flash } from "@/core/ui/flash";
import { createClubEvent } from "@/modules/agenda/data/clubEvents";
import { clubGames } from "@/modules/recos/data/club";

const plan = z.object({
  title: z.string().trim().min(1).max(150),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/).optional(),
  games: z.array(z.object({ recoId: z.string().uuid(), bringerId: z.string().uuid() })).min(1).max(20),
});

export type PlanState = { status: "idle" } | { status: "error"; message: string };

/**
 * A game night from the club's shelves: on the agenda with its programme (« Azul, Léa l'apporte »),
 * and each one bringing a game hears of it.
 */
export async function planGameNightAction(input: unknown): Promise<PlanState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const parsed = plan.safeParse(input);
  if (!parsed.success) return { status: "error", message: "Choisis au moins un jeu et une date." };
  if (!allow(`soiree-jeux:${session.member.id}`, 10, 60 * 60_000)) return { status: "error", message: "Doucement : réessaie dans un moment." };
  const me = session.member.id;
  const games = await clubGames(me);
  const chosen = parsed.data.games
    .map((c) => {
      const g = games.find((x) => x.recoId === c.recoId);
      const bringer = g?.owners.find((o) => o.memberId === c.bringerId);
      return g && bringer ? { title: g.title, bringer } : null;
    })
    .filter((c): c is NonNullable<typeof c> => !!c);
  if (!chosen.length) return { status: "error", message: "Ces jeux ne sont plus chez personne." };

  const programme = chosen.map((c) => `${c.title} (${c.bringer.me ? "je l'apporte" : `${c.bringer.name} l'apporte`})`).join(", ");
  const created = await createClubEvent(me, { title: parsed.data.title, eventDate: parsed.data.eventDate, startTime: parsed.data.startTime || null, description: `Au programme : ${programme}.` });
  await logActivity({ section: "agenda", kind: "club-event.added", actorId: me, subjectRef: `club-event:${created.id}`, payload: { title: created.title, eventDate: created.eventDate } });

  const byBringer = new Map<string, string[]>();
  for (const c of chosen) if (!c.bringer.me) byBringer.set(c.bringer.memberId, [...(byBringer.get(c.bringer.memberId) ?? []), c.title]);
  for (const [memberId, titles] of byBringer) {
    await createNotification({ memberId, kind: "jeux.bring", entityRef: `club-event:${created.id}`, payload: { by: session.user.name, titles, eventDate: created.eventDate, title: created.title } });
  }

  revalidatePath("/agenda");
  await flash("Soirée jeux ajoutée à l’agenda");
  redirect(`/agenda?month=${created.eventDate}`);
}
