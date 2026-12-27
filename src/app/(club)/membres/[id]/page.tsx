import { Disclosure } from "@/core/ui/components/Disclosure";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { childrenOf } from "@/modules/children/data";
import { getMemberProfile, getMemberProfileForEdit } from "@/modules/members/data/members";
import { computeGaugeDays } from "@/core/achievements/stats";
import { gaugePosition } from "@/core/achievements/gauge";
import { listCatalogForMember, listUnlockedBadges, syncMemberAchievements } from "@/core/achievements/engine";
import { Container } from "@/core/ui/components/Container";
import { SectionTitle } from "@/core/ui/components/Heading";
import { recordsOf } from "@/modules/arcade/data";
import { duelRecords } from "@/modules/duel/data/duels";
import { RECORD_NAMES } from "@/modules/duel/domain/engine";
import { GAMES, scoreLabel } from "@/modules/arcade/domain/games";
import { GameIcon } from "../../jeux/arcade/GameIcon";
import { MemberCard } from "@/core/ui/components/MemberCard";
import { AdminProfileEditor } from "./AdminProfileEditor";
import { memberLife, statLabel } from "@/core/achievements/club";
import { SectionTile } from "@/core/ui/components/SectionIcon";
import { POLES } from "@/core/ui/sections";
import { MemberTops } from "../../recos/MemberTops";
import { membersWithShelves } from "@/modules/recos/data/library";
import { mayVisit, villageMode } from "@/modules/village/data/access";
import { WaveButton } from "@/modules/village/ui/WaveButton";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = await getMemberProfile(id);
  return { title: d?.name || "Membre" };
}

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const { id } = await params;
  const profile = await getMemberProfile(id);
  if (!profile) notFound();

  const isAdmin = await isAdminModeActive();
  const self = profile.id === session.member.id;
  const mayWave = !self && (await villageMode()) === "open" && (await mayVisit(session.member));
  // Their Bibliothèque, when there's something in it one may see.
  const hasShelves = self || (await membersWithShelves(session.member.id)).some((m) => m.id === profile.id);
  // One's own page syncs the badges (a freshly earned one shows at once) and lists those still to earn.
  if (self) await syncMemberAchievements(profile.id);
  const catalog = self ? await listCatalogForMember(profile.id) : null;
  const records = await recordsOf(profile.id);
  const duelBook = await duelRecords();
  const duels = Object.entries(RECORD_NAMES).flatMap(([g, name]) => { const r = duelBook.get(`${g}:${profile.id}`); return r ? [{ id: g, name, ...r }] : []; });
  const [gaugeDays, badges, editable, life] = await Promise.all([
    computeGaugeDays(profile.id),
    listUnlockedBadges(profile.id),
    isAdmin ? getMemberProfileForEdit(profile.id) : Promise.resolve(null),
    memberLife(profile.id),
  ]);
  const children = await childrenOf(profile.id);
  const earned = catalog
    ? catalog.filter((a) => a.unlocked).map((a) => ({ key: a.key, icon: a.icon, name: a.name, text: a.description }))
    : badges.map((b) => ({ key: b.key, icon: b.icon, name: b.name, text: b.description }));
  const toEarn = (catalog ?? []).filter((a) => !a.unlocked).map((a) => ({ key: a.key, icon: a.secret ? "❓" : a.icon, name: a.name, text: a.description ?? a.hint ?? "Écusson secret." }));
  const hasActivity = gaugeDays.lentDays > 0 || gaugeDays.borrowedDays > 0;
  // The lender / borrower balance belongs to « Partager », among the rest of the member's club life.
  const gauge = hasActivity ? gaugePosition(gaugeDays.lentDays, gaugeDays.borrowedDays) : null;

  return (
    <Container>
      <Link href="/membres" className="text-sm font-medium text-muted hover:text-ink">
        ← Membres
      </Link>

      <div className="mt-4 max-w-md">
        <MemberCard
          name={profile.name || "Membre"}
          memberNumber={profile.memberNumber}
          image={profile.image}
          bio={profile.bio}
          joinedAt={profile.joinedAt}
          badges={badges}
        />
        {children.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            <span aria-hidden="true">🧸 </span>
            {children.map((c) => `${c.label}${c.age ? ` (${c.age})` : ""}`).join(", ")}
          </p>
        )}
        {mayWave && (
          <div className="mt-3">
            <WaveButton to={profile.id} name={profile.name || "ce membre"} />
          </div>
        )}
        {self && (
          // Discreet on purpose: the loans and borrowings have their own page, one tap away.
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/pretotheque/mine" className="font-medium text-muted underline-offset-2 hover:text-ink hover:underline">
              Mon activité (prêts et emprunts) →
            </Link>
            <Link href="/membres/moi/modifier" className="font-medium text-muted underline-offset-2 hover:text-ink hover:underline">
              ✏️ Modifier mon profil
            </Link>
          </p>
        )}
        {isAdmin && editable && (
          <div className="mt-3">
            <AdminProfileEditor
              memberId={editable.id}
              name={editable.name}
              bio={editable.bio}
              phone={editable.phone}
              householdSize={editable.householdSize}
            />
          </div>
        )}
      </div>

      <section className="mt-8">
        <SectionTitle>Au CLHUB</SectionTitle>
        {life.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Pas encore d&apos;activité au club : ça viendra !</p>
        ) : (
          <div className="mt-1 grid gap-x-8 sm:grid-cols-2">
            {POLES.map((pole) => {
              const p = life.find((x) => x.pole === pole.id);
              if (!p) return null;
              return (
                <div key={pole.id} className="flex gap-3 border-b border-line-soft py-3">
                  <SectionTile id={pole.id} size={36} />
                  <div className="min-w-0">
                    <p className="font-display font-extrabold text-ink">{pole.name}</p>
                    <ul className="mt-1 flex flex-col gap-0.5 text-sm text-muted">
                      {p.stats.map((x) => (
                        <li key={x.one}>
                          <span className="font-semibold text-ink tabular-nums">{x.n}</span> {statLabel(x)}
                        </li>
                      ))}
                      {pole.id === "partager" && gauge && (
                        <li>
                          {gauge.emoji} {gauge.label}
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <MemberTops memberId={profile.id} name={profile.name || "ce membre"} self={self} />
      {hasShelves && (
      <p className="mt-3">
        <Link href={self ? "/bibliotheque" : `/bibliotheque/de/${profile.id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-cat-bricolage hover:underline">
          {self ? "Ma bibliothèque ›" : `La bibliothèque de ${profile.name || "ce membre"} ›`}
        </Link>
      </p>
      )}

      {records.length > 0 && (
        <section className="mt-8">
          <SectionTitle>{self ? "Mes records d'arcade" : "Records d'arcade"}</SectionTitle>
          <div className="mt-3">
            <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {GAMES.map((g) => ({ g, r: records.find((x) => x.gameId === g.id) }))
                .filter((x) => x.r)
                .map(({ g, r }) => (
                  <li key={g.id} className="flex items-center justify-between gap-3">
                    <Link href={`/jeux/arcade/${g.id}`} className="flex items-center gap-2 font-medium text-ink hover:underline">
                      <GameIcon id={g.id} color={g.color} size={22} />
                      {g.name}
                    </Link>
                    <span className="tabular-nums text-muted">{scoreLabel(g, r!.best)}</span>
                  </li>
                ))}
            </ul>
            {!self && <p className="mt-3 text-xs text-muted">De quoi le défier : bats-le sur la borne.</p>}
          </div>
        </section>
      )}

      {duels.length > 0 && (
        <section className="mt-8">
          <SectionTitle>{self ? "Mes duels" : "Duels"}</SectionTitle>
          <div className="mt-3">
            <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {duels.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3">
                  <span className="font-medium text-ink">{d.name}</span>
                  <span className="tabular-nums text-muted">
                    {d.won} V · {d.lost} D{d.draw ? ` · ${d.draw} N` : ""} ({Math.round((d.won / (d.won + d.lost + d.draw)) * 100)} %)
                  </span>
                </li>
              ))}
            </ul>
            {!self && (
              <p className="mt-3 text-xs text-muted">
                <Link href="/jeux/arene/duel" className="font-semibold hover:underline">
                  Le défier en duel ›
                </Link>
              </p>
            )}
          </div>
        </section>
      )}

      <section id="ecussons" className="mt-8 scroll-mt-20">
        <SectionTitle>{self ? "Mes écussons" : "Écussons"}</SectionTitle>
        {/* What's been earned; what's left waits behind its button. */}
        {earned.length > 0 ? <Badges list={earned} /> : <p className="mt-3 text-sm text-muted">Aucun écusson débloqué pour l&apos;instant.</p>}
        {toEarn.length > 0 && (
          <Disclosure label={`Voir ceux qui restent (${toEarn.length})`} className="mt-2" summaryClassName="min-h-11 w-fit text-sm font-semibold text-primary">
            <Badges list={toEarn} dim />
          </Disclosure>
        )}
      </section>
    </Container>
  );
}

function Badges({ list, dim = false }: { list: { key: string; icon: string; name: string; text: string | null }[]; dim?: boolean }) {
  return (
    <ul className="mt-2 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
      {list.map((b) => (
        <li key={b.key} className={`flex items-start gap-3 py-2.5 ${dim ? "opacity-60" : ""}`}>
          <span className="text-2xl">{b.icon}</span>
          <div>
            <p className="text-sm font-semibold text-ink">{b.name}</p>
            <p className="mt-0.5 text-xs text-muted">{b.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
