import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { getOrCreateCalendarToken } from "@/modules/pretotheque/data/icalFeed";
import { CalendarFeedUrl } from "../CalendarFeedUrl";
import { PersonalCalendarForm } from "../PersonalCalendarForm";
import { SettingsHead } from "../SettingsRow";

export const metadata: Metadata = { title: "Calendriers" };

export default async function CalendarsPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const calendarUrl = `${appUrl}/api/ical/${await getOrCreateCalendarToken(session.member.id)}`;
  return (
    <Container size="sm">
      <SettingsHead title="Calendriers" />
      <section className="mt-6">
        <SectionTitle>Le CLHUB dans ton agenda</SectionTitle>
        <Card className="mt-3 p-5">
          <p className="text-sm text-muted">Abonne-toi à ce lien depuis ton agenda (Google Calendar, Apple Calendar…) pour voir tes emprunts et tes prêts confirmés.</p>
          <div className="mt-3">
            <CalendarFeedUrl url={calendarUrl} />
          </div>
        </Card>
      </section>
      <section className="mt-8">
        <SectionTitle>Ton agenda dans le CLHUB</SectionTitle>
        <Card className="mt-3 p-5">
          <PersonalCalendarForm currentUrl={session.member.personalCalendarUrl} />
        </Card>
      </section>
    </Container>
  );
}
