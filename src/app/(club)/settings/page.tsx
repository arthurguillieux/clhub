import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { SettingsGroup, SettingsRow } from "./SettingsRow";
import { SignOutButton } from "./SignOutButton";

export const metadata: Metadata = { title: "Paramètres" };

/** The old tabs (?onglet=…) still lead somewhere: links in mails and pages written before the list. */
const OLD_TABS: Record<string, string> = {
  profil: "/membres/moi/modifier",
  inviter: "/settings/inviter",
  notifications: "/settings/notifications",
  calendriers: "/settings/calendriers",
  ecussons: "/membres/moi#ecussons",
};

/**
 * Paramètres: how the site works for me, as one list like a phone's settings — each line opens its
 * page. What others see of me (the card, the badges, the tops) lives on « Mon profil ».
 */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ onglet?: string; depuis?: string }> }) {
  const { onglet, depuis } = await searchParams;
  if (onglet && OLD_TABS[onglet]) redirect(OLD_TABS[onglet]);
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  // The page the member came from (the profile menu passes it), for « Signaler un bug ».
  const from = typeof depuis === "string" && /^\/[^\s]{0,299}$/.test(depuis) && !depuis.startsWith("/settings") ? depuis : null;

  return (
    <Container size="sm">
      <PageTitle>Paramètres</PageTitle>

      <SettingsGroup label="Le club">
        <SettingsRow href="/settings/inviter" icon="✉️" label="Inviter quelqu'un" hint="Un lien par mail, et tes invitations" />
        <SettingsRow href="/settings/regime" icon="🥗" label="Mon régime alimentaire" hint="Pour les potlucks et les recettes" />
        <SettingsRow href="/settings/foyer" icon="🏠" label="Mon foyer" hint="Tu vis avec quelqu'un du club : une seule bibliothèque, un seul garage" />
      </SettingsGroup>

      <SettingsGroup label="Me prévenir">
        <SettingsRow href="/settings/notifications" icon="🔔" label="Notifications" hint="Sur ton téléphone et par mail" />
        <SettingsRow href="/settings/calendriers" icon="📅" label="Calendriers" hint="Le CLHUB dans ton agenda, ton agenda dans le CLHUB" />
      </SettingsGroup>

      <SettingsGroup label="Affichage">
        <SettingsRow href="/settings/apparence" icon="🌗" label="Apparence" hint="Sombre, clair ou automatique" />
      </SettingsGroup>

      {session.member.role === "admin" && (
        <SettingsGroup label="Admin">
          <SettingsRow href="/settings/admin" icon="🛡️" label="Mode admin" hint="Membres, signalements, annonces…" />
        </SettingsGroup>
      )}

      <SettingsGroup label="Aide">
        <SettingsRow href={from ? `/signaler?page=${encodeURIComponent(from)}` : "/signaler"} icon="🐞" label="Signaler un bug" hint={from ? `Sur la page ${from}` : undefined} />
        <SettingsRow href="/nouveautes" icon="✨" label="Nouveautés" hint="Ce qui a changé au CLHUB" />
      </SettingsGroup>

      <div className="mt-8">
        <SignOutButton />
      </div>
    </Container>
  );
}
