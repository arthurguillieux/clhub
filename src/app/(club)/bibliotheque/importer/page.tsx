import { Intro } from "@/core/ui/components/Intro";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { BabelioImport } from "./BabelioImport";

export const metadata: Metadata = { title: "Importer de Babelio" };

export default function ImportPage() {
  return (
    <Container>
      <Link href="/bibliotheque" className="text-sm font-medium text-muted hover:text-ink">
        ← Ma bibliothèque
      </Link>
      <div className="mt-4">
        <PageTitle section="bibliotheque">Importer de Babelio</PageTitle>
        <Intro className="mt-2" more={<>Sur Babelio, exporte ta bibliothèque : tu obtiens un fichier .csv. Choisis-le ici. Tes livres arrivent avec leur statut (lu, en cours, à lire, pense-bête), tes étoiles et la date où tu les as ajoutés, qui devient le jour où tu les as finis.</>}>
Choisis le fichier .csv exporté de Babelio.
</Intro>
      </div>
      <BabelioImport />
    </Container>
  );
}
