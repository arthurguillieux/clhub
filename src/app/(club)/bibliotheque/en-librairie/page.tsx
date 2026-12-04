import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { ShopScanner } from "./ShopScanner";

export const metadata: Metadata = { title: "En librairie" };

/** In a bookshop, a book in hand: do I have it already? Does someone of the club? */
export default function InTheBookshopPage() {
  return (
    <Container size="sm">
      <Link href="/bibliotheque" className="text-sm font-medium text-muted hover:text-ink">
        ← Ma bibliothèque
      </Link>
      <div className="mt-4">
        <PageTitle section="bibliotheque">En librairie</PageTitle>
        <p className="mt-1 text-sm text-muted [text-align:justify]">Un livre en main ? Scanne son code-barres : le CLHUB te dit si tu l&apos;as déjà, si quelqu&apos;un du club l&apos;a, ou si personne ne l&apos;a.</p>
      </div>
      <ShopScanner />
    </Container>
  );
}
