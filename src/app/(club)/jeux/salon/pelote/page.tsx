import type { Metadata } from "next";
import { Room } from "../Room";
import { Pelote } from "./Pelote";

export const metadata: Metadata = { title: "La pelote de laine" };

export default function PeloteLaine() {
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="sm">
      <Pelote />
    </Room>
  );
}
