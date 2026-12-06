import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { NewQuizForm } from "./NewQuizForm";

export const metadata: Metadata = { title: "Écrire un quiz" };

export default function NewQuizPage() {
  return (
    <Container size="sm">
      <Link href="/jeux/quiz" className="text-sm font-medium text-muted hover:text-ink">
        ← Quiz et buzzer
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">Écrire un quiz</PageTitle>
      </div>
      <p className="mt-2 text-sm text-muted [text-align:justify]">Donne-lui un titre, puis ajoute tes questions une par une : choix multiple, vrai ou faux, estimation, réponse libre, mise dans l&apos;ordre, avec une image ou un extrait audio si tu veux.</p>
      <div className="mt-6">
        <NewQuizForm />
      </div>
    </Container>
  );
}
