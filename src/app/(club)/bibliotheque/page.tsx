import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LibraryView, type LibraryParams } from "./LibraryView";
import { hashOf } from "./address";

export const metadata: Metadata = { title: "La bibliothèque" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<LibraryParams & { de?: string }> }) {
  const { de, ...sp } = await searchParams;
  // The old address of someone else's Bibliothèque (links kept in a mail, a favourite).
  if (de && /^[0-9a-f-]{36}$/i.test(de)) redirect(`/bibliotheque/de/${de}${hashOf(sp)}`);
  if (hashOf(sp)) redirect(`/bibliotheque${hashOf(sp)}`);
  return <LibraryView de={null} />;
}
