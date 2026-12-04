import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LibraryView, type LibraryParams } from "../../LibraryView";
import { hashOf } from "../../address";

export const metadata: Metadata = { title: "La bibliothèque" };

/** Another member's Bibliothèque. */
export default async function MemberLibraryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<LibraryParams> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (hashOf(sp)) redirect(`/bibliotheque/de/${id}${hashOf(sp)}`);
  return <LibraryView de={id} />;
}
