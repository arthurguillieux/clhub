import type { Metadata } from "next";
import { DamageCounter } from "./DamageCounter";

export const metadata: Metadata = { title: "Compteur de dégâts" };

/** Damage counter: one counter in the middle of the screen, or two facing each other across a board. */
export default function DegatsPage() {
  return <DamageCounter />;
}
