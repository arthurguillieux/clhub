"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/core/auth/session";
import { createNotification } from "@/core/notifications";
import { allow } from "@/core/net/rateLimit";
import { acceptHouseholdInvite, dropHouseholdInvite, inviteToHousehold, leaveHousehold } from "@/modules/household/data";

export type FoyerState = { status: "idle" } | { status: "sent"; name: string } | { status: "error"; message: string };

const done = () => {
  revalidatePath("/settings/foyer");
  revalidatePath("/bibliotheque", "layout");
  revalidatePath("/pretotheque", "layout");
  revalidatePath("/");
};

/** « On vit ensemble ? » to another member: they get a notification and answer here. */
export async function inviteAction(_prev: FoyerState, formData: FormData): Promise<FoyerState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const to = String(formData.get("member") ?? "");
  const name = String(formData.get("name") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(to)) return { status: "error", message: "Choisis le membre avec qui tu vis." };
  if (!allow(`foyer:${session.member.id}`, 10, 60 * 60_000)) return { status: "error", message: "Doucement : réessaie dans un moment." };
  const result = await inviteToHousehold(session.member.id, to);
  if (result === "self") return { status: "error", message: "C'est toi !" };
  if (result === "taken") return { status: "error", message: `${name || "Ce membre"} vit déjà avec quelqu'un d'autre au CLHUB.` };
  if (result === "sent") await createNotification({ memberId: to, kind: "household.invited", payload: { by: session.user.name } });
  done();
  return { status: "sent", name };
}

export async function acceptAction(inviteId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  const joined = await acceptHouseholdInvite(inviteId, session.member.id);
  if (joined) await createNotification({ memberId: joined.fromId, kind: "household.joined", payload: { by: session.user.name } });
  done();
}

export async function dropAction(inviteId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await dropHouseholdInvite(inviteId, session.member.id);
  done();
}

export async function leaveAction(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await leaveHousehold(session.member.id);
  done();
}
