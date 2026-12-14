"use server";

import { z } from "zod";
import { actDemo, demoMember } from "@/modules/loups/demo/live";
import { ROOMS, SAY_MAX, WINGS, type DemoView } from "@/modules/loups/demo/state";

const wing = z.enum(WINGS as [(typeof WINGS)[number], ...(typeof WINGS)[number][]]);
const schema = z.discriminatedUnion("t", [
  z.object({ t: z.literal("power"), on: z.boolean() }),
  z.object({ t: z.literal("door"), room: wing }),
  z.object({ t: z.literal("go"), room: z.enum(ROOMS) }),
  z.object({ t: z.literal("plan") }),
  z.object({ t: z.literal("search"), spot: z.string().max(20) }),
  z.object({ t: z.literal("weather"), weather: z.enum(["calme", "blizzard", "aurore"]) }),
  z.object({ t: z.literal("intrude"), from: wing }),
  z.object({ t: z.literal("penguin") }),
  z.object({ t: z.literal("gone") }),
  z.object({ t: z.literal("say"), text: z.string().max(SAY_MAX) }),
  z.object({ t: z.literal("reset") }),
]);

/** One gesture of the demonstration, from the phone or from the screen's keyboard. */
export async function demoAction(input: unknown): Promise<DemoView | null> {
  const me = await demoMember();
  const action = schema.safeParse(input);
  if (!me || !action.success) return null;
  return actDemo(me, action.data);
}
