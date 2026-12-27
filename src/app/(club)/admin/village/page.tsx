import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { LinkButton } from "@/core/ui/components/Button";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { villageMode } from "@/modules/village/data/access";
import { builderOf } from "@/modules/village/data/builder";
import { chestsForAdmin, giftsLeft } from "@/modules/village/data/chests";
import { loadVillage } from "@/modules/village/data/village";
import { women } from "@/modules/village/data/women";
import { householdLabel } from "@/modules/village/domain/homes";
import { isBare } from "@/modules/village/domain/house";
import { HomeVillage } from "@/modules/village/ui/HomeVillage";
import { Chests } from "./Chests";
import { FoundersPicker } from "./FoundersPicker";
import { ModePicker } from "./ModePicker";
import { WomenPicker } from "./WomenPicker";
import { PlanPicker } from "./PlanPicker";
import { Works } from "./Works";

/** What only comes now and then: engine/village.js › surprise. */
const SURPRISES = [
  ["dindon", "Le dindon en cavale"],
  ["danse", "Le code secret, dans l'Agora"],
  ["minuit", "Minuit pile"],
  ["avril", "Le 1er avril"],
  ["etoile", "L'étoile filante"],
  ["arc", "L'arc-en-ciel"],
  ["aurore", "L'aurore boréale"],
];

export const metadata: Metadata = { title: "Le village (admin)" };

export default async function VillageAdminPage() {
  const session = await requireAdmin();
  const [mode, chests, those, builder] = await Promise.all([villageMode(), chestsForAdmin(), women(), builderOf()]);
  const { homes, people, founders } = mode === "closed" ? { homes: [], people: [], founders: [] } : await loadVillage(session.member.id);
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "un membre";
  const members = people.map((p) => ({ id: p.id, name: p.name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return (
    <Container>
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Le village</PageTitle>
        <p className="mt-1 text-sm text-muted">Qui le voit. Tu peux changer d&apos;avis à tout moment.</p>
      </div>
      <ModePicker initial={mode} />
      {mode !== "closed" && (
        <Chests
          open={mode === "open"}
          left={giftsLeft(chests)}
          sent={chests.map((c) => ({ ...c, day: c.sentAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }) }))}
        />
      )}
      {mode !== "closed" && (
        <section aria-label="Qui est venu" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">Qui est venu</h2>
          <p className="mt-1 text-sm text-muted">Au village, une maison n&apos;apparaît qu&apos;à la première visite. Avant, c&apos;est un terrain vide avec un nom sur la pancarte.</p>
          <dl className="mt-3 space-y-3 text-sm">
            {[
              { title: "Déjà venus", list: people.filter((p) => p.came) },
              { title: "Pas encore venus", list: people.filter((p) => !p.came) },
            ].map((g) => (
              <div key={g.title}>
                <dt className="font-semibold">
                  {g.title} ({g.list.length})
                </dt>
                <dd className="text-muted">{g.list.length ? g.list.map((p) => p.name).join(", ") : "Personne"}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {mode !== "closed" && (
        <section aria-label="L'aile des fondateurs" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">L&apos;aile des fondateurs</h2>
          <p className="mt-1 text-sm text-muted">Chacun a son animal totem : c&apos;est son portrait à l&apos;huile, à l&apos;entrée du musée, et le blason de son aile dans l&apos;Agora. Tant qu&apos;il n&apos;est pas choisi, un point d&apos;interrogation tient la place. Chacun peut graver sa devise sous son portrait. La première fois, une ligne l&apos;annonce dans les Nouveautés.</p>
          <FoundersPicker members={members} initial={founders.map(({ id, seat, totem }) => ({ id, seat, totem }))} />
        </section>
      )}
      {mode !== "closed" && (
        <section aria-label="Les femmes du club" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">Les femmes du club</h2>
          <p className="mt-1 text-sm text-muted">Dans l&apos;aile de Sekhmet, elles seules peuvent écrire dans le grimoire. Tout le reste est ouvert à tous.</p>
          <WomenPicker members={members} initial={those} />
        </section>
      )}
      {mode !== "closed" && (
        <section aria-label="Les chantiers" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">Les chantiers</h2>
          <p className="mt-1 text-sm text-muted">Au village, ce qui se prépare porte un panneau « en construction » : tout le monde le voit, personne ne le passe. Sauf une personne, pour aller voir où ça en est.</p>
          <Works name={builder?.name ?? null} mine={builder?.id === session.member.id} />
        </section>
      )}
      {mode !== "closed" && (
        <section aria-label="L'essayer" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">L&apos;essayer</h2>
          <LinkButton href="/village" className="mt-3">
            Entrer au village
          </LinkButton>
          <p className="mt-6 text-sm text-muted">Ce que chacun trouvera en haut de son accueil le jour de l&apos;ouverture, toi compris. Touche-le pour voir la surprise, autant de fois que tu veux :</p>
          <HomeVillage state="new" trying />
          <h2 className="mt-8 font-display text-lg font-extrabold">Les surprises</h2>
          <p className="mt-1 text-sm text-muted">Elles viennent quand elles veulent. Touche-en une pour la voir tout de suite : toi seul la verras, et ton album n&apos;en gardera rien.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SURPRISES.map(([k, name]) => (
              <LinkButton key={k} href={`/village?essai=${k}`} variant="ghost">
                {name}
              </LinkButton>
            ))}
          </div>
          <h2 className="mt-8 font-display text-lg font-extrabold">Minuit dans l&apos;Agora</h2>
          <p className="mt-1 text-sm text-muted">Le 31 décembre à 23 h 30, tout le club reçoit une notification et un grand bouton apparaît sur l&apos;accueil. L&apos;écran de la télé s&apos;ouvre dans le navigateur d&apos;un ordinateur branché dessus, dès le début de la soirée si tu veux.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="/village?tele=1">Ouvrir l&apos;écran de la télé</LinkButton>
            <LinkButton href="/village?tele=1&essai=reveillon" variant="ghost">
              Essayer sur la télé
            </LinkButton>
            <LinkButton href="/village?essai=reveillon" variant="ghost">
              Essayer sur ce téléphone
            </LinkButton>
          </div>
          <h2 className="mt-8 font-display text-lg font-extrabold">Charger un plan</h2>
          <p className="mt-1 text-sm text-muted">Une maison préparée dans un fichier prend la place d&apos;une autre, jardin et meubles compris. Ses habitants la décorent ensuite comme d&apos;habitude.</p>
          <PlanPicker
            homes={homes
              .map((h) => ({ who: h.members[0]!, name: householdLabel(h.members.map(nameOf)), mine: h.members.includes(session.member.id), bare: isBare(h.house) }))
              .sort((a, b) => Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name, "fr"))}
          />
        </section>
      )}
    </Container>
  );
}
