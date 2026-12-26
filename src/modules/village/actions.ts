"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/core/auth/config";
import { getSession } from "@/core/auth/session";
import { saveAvatar } from "@/core/storage/avatar";
import { isParent } from "@/modules/children/data";
import { mayVisit, villageMode } from "./data/access";
import { homeOf, progressOf } from "./data/prizes";
import { markDiscovered, saveChildLook, saveHouse, saveLook, saveOwnHouse } from "./data/village";
import type { House } from "./domain/house";
import { readLook, type Look } from "./domain/look";
import type { Progress } from "./domain/prizes";

async function villager() {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) throw new Error("Le village n'est pas ouvert.");
  return session;
}

/** They've seen the village come out of the ground: from now on, the band. */
export async function discoverVillageAction(): Promise<void> {
  const { member } = await villager();
  // An admin trying it before the others will discover it again with them.
  if ((await villageMode()) === "open") await markDiscovered(member.id);
}

export async function saveLookAction(look: Look): Promise<void> {
  await saveLook((await villager()).member.id, readLook(look));
}

export async function saveChildLookAction(childId: string, look: Look): Promise<void> {
  const { member } = await villager();
  if (!(await isParent(childId, member.id))) throw new Error("Seuls ses parents peuvent l'habiller.");
  await saveChildLook(childId, readLook(look));
}

/** A house to oneself, or back under the household's roof. */
export async function chooseHouseAction(own: boolean): Promise<void> {
  await saveOwnHouse((await villager()).member.id, own === true);
}

/** What was just moved, painted or built at home. */
export async function saveHouseAction(homeId: string, house: House, rev: number): Promise<number | "stale" | "refused"> {
  const { member } = await villager();
  if (typeof homeId !== "string" || !Number.isInteger(rev)) return "refused";
  return saveHouse(member.id, homeId, house, rev);
}

/** How far my home is on what can be won for it. */
export async function prizesAction(): Promise<Progress> {
  const { member } = await villager();
  return progressOf((await homeOf(member.id))?.members ?? [member.id]);
}

const PNG = "data:image/png;base64,";

/** The villager's portrait, drawn by the browser, as the member's photo everywhere in the club. */
export async function useLookAsPhotoAction(picture: string): Promise<void> {
  const { member } = await villager();
  if (typeof picture !== "string" || !picture.startsWith(PNG) || picture.length > 1_500_000) throw new Error("Cette image n'est pas lisible.");
  const url = await saveAvatar(member.id, Buffer.from(picture.slice(PNG.length), "base64"));
  await auth.api.updateUser({ body: { image: url }, headers: await headers() });
  revalidatePath("/", "layout");
}
