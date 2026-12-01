import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { Card } from "@/core/ui/components/Card";
import { DietaryPrefsForm } from "../DietaryPrefsForm";
import { SettingsHead } from "../SettingsRow";

export const metadata: Metadata = { title: "Mon régime alimentaire" };

export default async function DietPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  return (
    <Container size="sm">
      <SettingsHead title="Mon régime alimentaire">Les organisateurs de potlucks le voient, et les recettes peuvent être filtrées pour toi.</SettingsHead>
      <Card className="mt-6 p-5">
        <DietaryPrefsForm dietaryTags={session.member.dietaryTags} dietaryNotes={session.member.dietaryNotes} />
      </Card>
    </Container>
  );
}
