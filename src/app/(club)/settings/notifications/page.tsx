import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { Card } from "@/core/ui/components/Card";
import { SectionTitle } from "@/core/ui/components/Heading";
import { countDevices, vapidPublicKey } from "@/core/notifications/push";
import { NotificationPrefsForm } from "../NotificationPrefsForm";
import { PushSetup } from "./PushSetup";
import { SettingsHead } from "../SettingsRow";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const [publicKey, devices] = await Promise.all([vapidPublicKey(), countDevices(session.member.id)]);
  return (
    <Container size="sm">
      <SettingsHead title="Notifications">Ce qui arrive dans le CLHUB t&apos;attend toujours sous la cloche, en haut ; ici, tu choisis ce qui te prévient aussi sur ton téléphone et par mail.</SettingsHead>
      <section className="mt-6">
        <SectionTitle>Sur ton téléphone</SectionTitle>
        <Card className="mt-3 p-5">
          <PushSetup publicKey={publicKey} devices={devices} notifPrefs={session.member.notifPrefs} />
        </Card>
      </section>
      <section className="mt-8">
        <SectionTitle>Par mail</SectionTitle>
        <Card className="mt-3 p-5">
          <NotificationPrefsForm notifPrefs={session.member.notifPrefs} />
        </Card>
      </section>
    </Container>
  );
}
