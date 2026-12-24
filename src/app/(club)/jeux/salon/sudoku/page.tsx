import type { Metadata } from "next";
import { Room } from "../Room";
import { SudokuGame } from "./SudokuGame";

export const metadata: Metadata = { title: "Le sudoku" };

export default function SudokuPage() {
  return (
    <Room back={{ href: "/jeux/salon", label: "Le salon" }} size="sm">
      <SudokuGame />
    </Room>
  );
}
