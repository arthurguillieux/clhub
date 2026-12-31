import type { Metadata } from "next";
import { Room } from "../Room";
import { Souris } from "./Souris";

export const metadata: Metadata = { title: "La souris" };

/** `?grille=difficile`: the big board. */
export default async function SourisPage({ searchParams }: { searchParams: Promise<{ grille?: string }> }) {
  const { grille } = await searchParams;
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="sm">
      <Souris size={grille === "difficile" ? "hard" : "small"} />
    </Room>
  );
}
