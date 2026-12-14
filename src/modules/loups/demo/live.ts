import { getSession } from "@/core/auth/session";
import { notifyGame } from "@/modules/killer/data/notifier";
import { ANTARCTICA } from "../scenarios/antarctica";
import { unlockedScenarios } from "../scenarios/data";
import { START, applyDemo, type DemoAction, type DemoView } from "./state";

/**
 * The demonstration's state, one per member, in memory only: nothing to clean up, and a restart simply
 * puts it back to the start. On globalThis so every route bundle shares it.
 */
const holder = globalThis as typeof globalThis & { __clhubStationDemo?: Map<string, DemoView> };
const demos = (holder.__clhubStationDemo ??= new Map());

/** A version no earlier screen can have seen, even after a restart. */
const fresh = (): DemoView => ({ ...START, version: Date.now() });

export const demoRoom = (memberId: string) => `station-demo:${memberId}`;
export const demoOf = (memberId: string): DemoView => {
  const known = demos.get(memberId);
  if (known) return known;
  const created = fresh();
  demos.set(memberId, created);
  return created;
};

export function actDemo(memberId: string, action: DemoAction): DemoView {
  const before = demoOf(memberId);
  const { version, ...state } = before;
  const next = { ...applyDemo(state, action), version: version + 1 };
  demos.set(memberId, next);
  notifyGame(demoRoom(memberId));
  return next;
}

/** Signed in, and the special scenario opened: the phone and the screen are the same member's. */
export async function demoMember(): Promise<string | null> {
  const session = await getSession();
  if (!session) return null;
  return (await unlockedScenarios(session.member.id)).includes(ANTARCTICA.id) ? session.member.id : null;
}
