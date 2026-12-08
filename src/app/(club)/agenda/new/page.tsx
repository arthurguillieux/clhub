import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { NewClubEventForm } from "./NewClubEventForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nouvel évènement" };

export default async function NewClubEventPage({ searchParams }: { searchParams: Promise<{ jour?: string }> }) {
  const { jour } = await searchParams;
  return (
    <Container>
      <PageTitle section="agenda">Ajouter un évènement</PageTitle>
      <p className="mt-2 text-sm text-muted">
        Une grande étape à marquer sur l&apos;agenda du club — un anniversaire, un weekend, une
        fête. Visible de tous, mais ça ne touche jamais aux agendas personnels de chacun.
      </p>

      <Card className="mt-6 p-5">
        <NewClubEventForm day={typeof jour === "string" && /^\d{4}-\d{2}-\d{2}$/.test(jour) ? jour : undefined} />
      </Card>
    </Container>
  );
}
