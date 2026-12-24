import type { Metadata } from "next";
import { Room } from "../Room";
import { Souris } from "./Souris";

export const metadata: Metadata = { title: "La souris" };

export default function SourisPage() {
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="sm">
      <Souris />
    </Room>
  );
}
