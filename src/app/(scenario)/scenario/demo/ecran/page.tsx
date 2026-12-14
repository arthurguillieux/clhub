import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { demoMember, demoOf } from "@/modules/loups/demo/live";
import { Screen } from "./Screen";

export const metadata: Metadata = { title: "Station témoin", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#05080c" };

export default async function DemoScreenPage() {
  const me = await demoMember();
  if (!me) redirect("/jeux/loups/scenarios");
  return (
    <main className="scn">
      <Screen initial={demoOf(me)} />
    </main>
  );
}
