import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { Card } from "@/core/ui/components/Card";
import { NotificationPrefsForm } from "../NotificationPrefsForm";
import { SettingsHead } from "../SettingsRow";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  return (
    <Container size="sm">
      <SettingsHead title="Notifications">Ce qui arrive dans le CLHUB t&apos;attend toujours sur l&apos;accueil ; ici, tu choisis ce qui t&apos;arrive aussi par mail.</SettingsHead>
      <Card className="mt-6 p-5">
        <NotificationPrefsForm notifPrefs={session.member.notifPrefs} />
      </Card>
    </Container>
  );
}
