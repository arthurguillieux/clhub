import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { buzzerQrSvg } from "@/core/qrcode";
import { villageMember } from "@/core/db/schema";
import { mayVisit, villageMode } from "@/modules/village/data/access";
import { lastSpot } from "@/modules/village/data/lastSpot";
import { VillageApp } from "@/modules/village/ui/VillageApp";

export const metadata: Metadata = { title: "Le village" };

export default async function VillagePage({ searchParams }: { searchParams: Promise<{ chez?: string; avatar?: string; coffre?: string; mot?: string; essai?: string; minuit?: string; tele?: string; cadre?: string; terrain?: string; voile?: string; bouteilles?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  if (!(await mayVisit(session.member))) redirect("/");
  const { chez, avatar, coffre, mot, essai, minuit, tele, cadre, terrain, voile, bouteilles } = await searchParams;
  const [row] = await db.select({ at: villageMember.discoveredAt }).from(villageMember).where(eq(villageMember.memberId, session.member.id));
  const tv = tele === "1";
  const night = tv || minuit === "1" || (essai === "reveillon" && session.member.role === "admin") ? { tv, qr: tv ? await buzzerQrSvg(`${process.env.APP_URL ?? "http://localhost:3000"}/village?minuit=1`) : undefined } : null;
  const back = night || essai ? null : await lastSpot(session.member.id);
  return <VillageApp back={back} night={night} start={{ home: chez ?? null, look: avatar === "1", chest: coffre === "1", note: mot === "1", plot: terrain === "1", work: cadre ?? null, veil: voile === "1", bottles: bouteilles === "1" }} discovered={!!row?.at || (await villageMode()) !== "open"} trying={session.member.role === "admin" ? (essai ?? null) : null} />;
}
