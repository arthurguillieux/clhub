import { notFound } from "next/navigation";
import { getReco } from "@/modules/recos/data/recos";
import { RecoFiche } from "@/app/(club)/recos/[id]/RecoFiche";
import { FicheSheet } from "@/app/(club)/bibliotheque/FicheSheet";

/** A fiche opened from the shelves: in a sheet over them (reloaded, /recos/[id] shows it as a page). */
export default async function FicheOverShelves({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getReco(id);
  if (!r) notFound();
  return (
    <FicheSheet title={r.title}>
      <RecoFiche reco={r} />
    </FicheSheet>
  );
}
