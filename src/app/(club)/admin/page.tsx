import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Glyph } from "@/core/ui/components/SectionIcon";
import { RelativeTime } from "@/core/ui/components/RelativeTime";
import { listAllMembersForAdmin } from "@/modules/admin/data/members";
import { listBugReports } from "@/modules/bugs/data";
import { listInvitations } from "@/modules/invitations/data";
import { lastAnnouncementAt } from "@/modules/announcements/send";

export const metadata: Metadata = { title: "Admin" };

const ICONS = {
  etoile: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z" />,
  boite: (
    <>
      <path d="M16.5 9.4 7.5 4.21" />
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  alerte: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  maison: (
    <>
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      <path d="M9 21v-7h6v7" />
    </>
  ),
  courbe: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 5-6" />
    </>
  ),
};

function Icon({ name }: { name: keyof typeof ICONS | "membres" | "buzzer" }) {
  if (name === "membres" || name === "buzzer") return <Glyph name={name} size={20} />;
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

type Row = { href: string; title: string; hint: string; icon: keyof typeof ICONS | "membres" | "buzzer"; count?: number };

function Group({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-1.5 text-xs font-semibold tracking-[0.14em] text-muted uppercase">{title}</h2>
      <ul className="divide-y divide-line-soft overflow-hidden rounded-card border border-line bg-surface">
        {rows.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset">
              <span className="text-primary">
                <Icon name={r.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">{r.title}</span>
                <span className="block text-xs text-muted">{r.hint}</span>
              </span>
              {r.count ? <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-ink">{r.count}</span> : null}
              <span aria-hidden="true" className="text-muted">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stat({ href, value, label, hot }: { href: string; value: React.ReactNode; label: string; hot?: boolean }) {
  return (
    <Link href={href} className={`rounded-card border bg-surface p-3 transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${hot ? "border-accent" : "border-line"}`}>
      <b className={`block font-display text-2xl font-extrabold ${hot ? "text-accent" : "text-ink"}`}>{value}</b>
      <span className="text-xs text-muted">{label}</span>
    </Link>
  );
}

export default async function AdminPage() {
  await requireAdmin();
  const [members, invitations, bugs, lastAnnouncement] = await Promise.all([listAllMembersForAdmin(), listInvitations(null), listBugReports(), lastAnnouncementAt()]);
  const waiting = invitations.filter((i) => i.status !== "joined").length;
  const toSort = bugs.filter((b) => b.status === "new").length;

  return (
    <Container>
      <PageTitle>Admin</PageTitle>
      <p className="mt-1 text-sm text-muted">Ce qui demande ton attention, puis le reste.</p>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat href="/admin/membres" value={members.length} label={members.length > 1 ? "membres" : "membre"} />
        <Stat href="/admin/membres" value={waiting} label={waiting > 1 ? "invitations en attente" : "invitation en attente"} />
        <Stat href="/admin/bugs" value={toSort} label={toSort > 1 ? "signalements à traiter" : "signalement à traiter"} hot={toSort > 0} />
        <Stat href="/admin/annonce" value={lastAnnouncement ? <RelativeTime date={lastAnnouncement} /> : "–"} label={lastAnnouncement ? "dernière annonce" : "aucune annonce encore"} />
      </div>

      <div className="mt-6 flex flex-col gap-5">
        <Group title="Le CLHUB" rows={[
          { href: "/admin/membres", title: "Membres", hint: "Inviter, changer un rôle, supprimer un compte", icon: "membres" },
          { href: "/admin/objets", title: "Objets", hint: "Les objets du club, les catégories des dons, l'export de la bibliothèque", icon: "boite" },
          { href: "/admin/decor", title: "Décor du club", hint: "Noël, Halloween… ou suivre le calendrier", icon: "etoile" },
          { href: "/admin/village", title: "Le village", hint: "L'essayer entre admins, puis l'ouvrir à tout le monde", icon: "maison" },
        ]} />
        <Group title="Communiquer" rows={[
          { href: "/admin/annonce", title: "Envoyer une annonce", hint: "Un mail, avec un essai pour toi d'abord", icon: "mail" },
          { href: "/admin/notification", title: "Envoyer une notification", hint: "Quelques mots, à un membre ou à plusieurs", icon: "buzzer" },
        ]} />
        <Group title="Données" rows={[
          { href: "/admin/bugs", title: "Signalements", hint: "Les bugs des membres et les erreurs du serveur", icon: "alerte", count: toSort },
          { href: "/admin/arcade", title: "La borne en chiffres", hint: "Parties, scores, difficulté", icon: "courbe" },
        ]} />
      </div>
    </Container>
  );
}
