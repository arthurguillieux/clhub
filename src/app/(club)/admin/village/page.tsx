import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { LinkButton } from "@/core/ui/components/Button";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { villageMode } from "@/modules/village/data/access";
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

/** What only comes now and then: engine/village.js › surprise. */
const SURPRISES = [
  ["dindon", "Le dindon en cavale"],
  ["danse", "Le code secret, dans l'Agora"],
  ["concert", "Le concert du samedi"],
  ["minuit", "Minuit pile"],
  ["avril", "Le 1er avril"],
  ["etoile", "L'étoile filante"],
  ["arc", "L'arc-en-ciel"],
  ["aurore", "L'aurore boréale"],
];

export const metadata: Metadata = { title: "Le village (admin)" };

export default async function VillageAdminPage() {
  const session = await requireAdmin();
  const [mode, chests, those] = await Promise.all([villageMode(), chestsForAdmin(), women()]);
  const { homes, people, founders } = mode === "closed" ? { homes: [], people: [], founders: [] } : await loadVillage(session.member.id);
  const housed = (id: string) => homes.some((h) => h.up && h.members.includes(id));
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
        <section aria-label="Qui a sa maison" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">Qui a sa maison</h2>
          <p className="mt-1 text-sm text-muted">Au village, chacun choisit son terrain et y fait apparaître sa maison, s&apos;il le souhaite. Ceux qui n&apos;en ont pas s&apos;y promènent comme les autres.</p>
          <dl className="mt-3 space-y-3 text-sm">
            {[
              { title: "Ont leur maison", list: people.filter((p) => housed(p.id)) },
              { title: "Pas encore de maison", list: people.filter((p) => !housed(p.id)) },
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
          <p className="mt-1 text-sm text-muted">Au village, ce qui se prépare porte un panneau « en construction ». Tout le monde le voit ; les admins passent derrière, en marchant droit dessus. Avec « Voir comme un membre », il t&apos;arrête aussi.</p>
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
