import type { Metadata } from "next";
import { Room } from "../Room";
import { Solitaire } from "./Solitaire";

export const metadata: Metadata = { title: "Le solitaire" };

export default function SolitairePage() {
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="table">
      <Solitaire />
    </Room>
  );
}
