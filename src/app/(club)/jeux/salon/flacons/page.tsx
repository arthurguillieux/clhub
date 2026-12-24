import type { Metadata } from "next";
import { Room } from "../Room";
import { Flacons } from "./Flacons";

export const metadata: Metadata = { title: "Les flacons" };

export default function FlaconsPage() {
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="sm">
      <Flacons />
    </Room>
  );
}
