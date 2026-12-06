import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Card } from "@/core/ui/components/Card";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { curveOf } from "@/modules/arcade/data";
import { TUNING } from "@/modules/arcade/domain/breakout";

export const metadata: Metadata = { title: "La courbe du casse-briques" };

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** What the club's real casse-briques games say about the difficulty: how long they last, how far they go, where they stop. */
export default async function ArcadeCurvePage() {
  await requireAdmin();
  const c = await curveOf("casse-briques");
  const max = c.reached[0]?.games ?? 1;
  return (
    <Container size="lg">
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>La courbe du casse-briques</PageTitle>
        <p className="mt-1 text-sm text-muted [text-align:justify]">
          Chaque partie jouée depuis le rééquilibrage garde son niveau atteint et sa durée. Ici, ce que les vraies parties du club racontent : la durée d&apos;une partie, jusqu&apos;où l&apos;on va, et à quel niveau on s&apos;arrête.
        </p>
      </div>

      {c.games === 0 ? (
        <Card className="mt-6 p-5">
          <p className="text-sm text-muted">Aucune partie pour l&apos;instant : les chiffres arrivent dès que le club a joué.</p>
        </Card>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-muted">Parties</p>
              <p className="font-display text-3xl font-extrabold text-ink">{c.games}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-muted">Durée médiane</p>
              <p className="font-display text-3xl font-extrabold text-ink">{c.medianSeconds === null ? "—" : mmss(c.medianSeconds)}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-muted">Niveau médian atteint</p>
              <p className="font-display text-3xl font-extrabold text-ink">{c.medianLevel ?? "—"}</p>
            </Card>
          </div>

          <h2 className="mt-8 font-display text-lg font-extrabold text-ink">Jusqu&apos;où l&apos;on va</h2>
          <Card className="mt-3 p-5">
            <ul className="flex flex-col gap-1.5 text-sm">
              {c.reached
                .filter((r) => r.games > 0)
                .map((r) => (
                  <li key={r.level} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-muted">Niveau {r.level}</span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full bg-surface-raised">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round((r.games / max) * 100)}%` }} />
                    </span>
                    <span className="w-24 shrink-0 text-right tabular-nums text-ink">
                      {Math.round((r.games / max) * 100)} % ({r.games})
                    </span>
                  </li>
                ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Part des parties qui ont atteint chaque niveau. Une chute brutale d&apos;un niveau au suivant : c&apos;est là que la courbe est trop raide.</p>
          </Card>

          <h2 className="mt-8 font-display text-lg font-extrabold text-ink">Les dernières parties</h2>
          <Card className="mt-3 overflow-x-auto p-5">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="pb-2 font-medium">Joueur</th>
                  <th className="pb-2 font-medium">Quand</th>
                  <th className="pb-2 text-right font-medium">Niveau</th>
                  <th className="pb-2 text-right font-medium">Durée</th>
                  <th className="pb-2 text-right font-medium">Score</th>
                </tr>
              </thead>
              <tbody className="tabular-nums text-ink">
                {c.latest.map((g, i) => (
                  <tr key={i} className="border-t border-line-soft">
                    <td className="py-1.5">{g.name}</td>
                    <td className="py-1.5 text-muted">{day.format(new Date(g.playedAt))}</td>
                    <td className="py-1.5 text-right">{g.level}</td>
                    <td className="py-1.5 text-right">{mmss(g.seconds)}</td>
                    <td className="py-1.5 text-right">{new Intl.NumberFormat("fr-FR").format(g.score)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <h2 className="mt-8 font-display text-lg font-extrabold text-ink">Les réglages actuels</h2>
      <Card className="mt-3 p-5 text-sm text-muted [text-align:justify]">
        Bille à {TUNING.speedStart} px/s au niveau 1, +{TUNING.speedPerLevel} par niveau (plafond {TUNING.speedMax}) ; chaque brique cassée l&apos;accélère de {Math.round((TUNING.hitBoost - 1) * 1000) / 10} % (jusqu&apos;à ×{TUNING.hitCap}) ; raquette de {TUNING.paddleStart} px, −{TUNING.paddlePerLevel} par niveau (minimum {TUNING.paddleMin}) ; {TUNING.rowsStart} rangées de briques au départ, une de plus par niveau ; une capsule tombe d&apos;une brique cassée sur {Math.round(1 / TUNING.dropChance)} environ. Ces nombres sont dans <code>TUNING</code> (breakout.ts) ; <code>npx tsx scripts/breakout-curve.ts</code> en donne la courbe simulée avant de jouer.
      </Card>
    </Container>
  );
}
