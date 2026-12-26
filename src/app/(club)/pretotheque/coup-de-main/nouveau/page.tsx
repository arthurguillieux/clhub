import { Intro } from "@/core/ui/components/Intro";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { today } from "@/core/date";
import { AskForm } from "./AskForm";

export const metadata: Metadata = { title: "Besoin d'un coup de main ?" };

export default function NewHelpPage() {
  return (
    <Container size="sm">
      <Link href="/pretotheque/coup-de-main" className="-my-2 inline-block py-2 text-sm text-muted hover:text-ink">
        ← Les coups de main
      </Link>
      <PageTitle section="pretotheque">Besoin d&apos;un coup de main ?</PageTitle>
      <Intro className="mt-2" more={<>Du matériel à emprunter, des personnes pour t&apos;aider, ou les deux : tout le club est prévenu et chacun répond d&apos;un geste. Quelqu&apos;un a peut-être l&apos;outil, ou un ami ou un parent qui l&apos;a. Tu choisis, et ce que le club prête est réservé pour toi dans la Prêtothèque.</>}>
Du matériel, des bras, ou les deux : tout le club est prévenu.
</Intro>
      <Card className="mt-6 p-5">
        <AskForm today={today()} />
      </Card>
    </Container>
  );
}
