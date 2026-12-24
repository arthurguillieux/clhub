import type { Metadata } from "next";
import { CombatApp } from "./CombatApp";

export const metadata: Metadata = { title: "Combat" };

/** Combat: the damage counter (up) and the life counter (down), one tool with two tabs. */
export default function CombatPage() {
  return <CombatApp />;
}
