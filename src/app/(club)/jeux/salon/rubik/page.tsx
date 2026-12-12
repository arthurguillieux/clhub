import type { Metadata } from "next";
import { Room } from "../Room";
import { Rubik } from "./Rubik";

export const metadata: Metadata = { title: "Rubik’s Clhub" };

export default function RubikClhub() {
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="sm">
      <Rubik />
    </Room>
  );
}
