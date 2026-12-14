import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { demoMember, demoOf } from "@/modules/loups/demo/live";
import { Remote } from "./Remote";

export const metadata: Metadata = { title: "Piloter la station témoin", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#05080c" };

export default async function DemoRemotePage() {
  const me = await demoMember();
  if (!me) redirect("/jeux/loups/scenarios");
  return (
    <main className="scn min-h-dvh">
      <Remote initial={demoOf(me)} />
    </main>
  );
}
