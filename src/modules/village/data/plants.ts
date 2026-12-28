import { eq } from "drizzle-orm";
import { today } from "@/core/date";
import { db } from "@/core/db/client";
import { villageHome, villageWatering } from "@/core/db/schema";
import type { House } from "../domain/house";
import { isTank } from "../domain/pets";
import { plantsOf } from "../domain/plants";
import { readHouse } from "../domain/read";

/** By home, the last day each plant was watered. */
export async function wateredIn(): Promise<Record<string, Record<string, string>>> {
  const out: Record<string, Record<string, string>> = {};
  for (const r of await db.select().from(villageWatering)) (out[r.homeId] ??= {})[r.plant] = r.day;
  return out;
}
/** An aquarium that arrives in a home is clean that day: its water only turns afterwards. */
export async function fillTanks(homeId: string, before: House | null, after: House): Promise<void> {
  const had = plantsOf(before?.items ?? []);
  const fresh = [...plantsOf(after.items).keys()].filter((id) => isTank(id.split("#")[0]!) && !had.has(id));
  const day = today();
  if (fresh.length) await db.insert(villageWatering).values(fresh.map((plant) => ({ homeId, plant, day }))).onConflictDoUpdate({ target: [villageWatering.homeId, villageWatering.plant], set: { day } });
}
/** By anyone in the village. False when there is no such plant in that home. */
export async function waterPlant(homeId: string, plant: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(homeId)) return false;
  const [home] = await db.select({ house: villageHome.house }).from(villageHome).where(eq(villageHome.id, homeId));
  const house = home && readHouse(home.house);
  if (!house || !plantsOf(house.items).has(plant)) return false;
  const day = today();
  await db.insert(villageWatering).values({ homeId, plant, day }).onConflictDoUpdate({ target: [villageWatering.homeId, villageWatering.plant], set: { day } });
  return true;
}
