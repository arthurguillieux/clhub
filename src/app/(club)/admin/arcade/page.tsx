import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Card } from "@/core/ui/components/Card";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { curveOf, statsByGame } from "@/modules/arcade/data";
import { GAMES, gameById, scoreLabel } from "@/modules/arcade/domain/games";
import { TUNING } from "@/modules/arcade/domain/breakout";

export const metadata: Metadata = { title: "La borne d'arcade en chiffres" };

/** The games that report a level (or a wave) with each score: their difficulty curve can be read. */
const CURVES: Record<string, string> = { "casse-briques": "Niveau", glouton: "Niveau", demenagement: "Niveau", buffet: "Tablée" };
const nf = new Intl.NumberFormat("fr-FR");

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** What the club's real casse-briques games say about the difficulty: how long they last, how far they go, where they stop. */
export default async function ArcadeCurvePage({ searchParams }: { searchParams: Promise<{ jeu?: string }> }) {
  await requireAdmin();
  const asked = (await searchParams).jeu ?? "casse-briques";
  const curveGame = gameById(asked && CURVES[asked] ? asked : "casse-briques")!;
  const levelWord = CURVES[curveGame.id]!;
  const [stats, c] = await Promise.all([statsByGame(), curveOf(curveGame.id)]);
  const byId = new Map(stats.map((x) => [x.gameId, x]));
  const max = c.reached[0]?.games ?? 1;
  return (
    <Container size="lg">
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>La borne d&apos;arcade en chiffres</PageTitle>
        <p className="mt-1 text-sm text-muted [text-align:justify]">
          Ce que les vraies parties du club racontent, jeu par jeu : combien on joue, quel score fait une partie ordinaire à côté du record, combien de temps elle dure. De quoi décider quoi régler (vitesse, difficulté, bonus).
        </p>
      </div>

      <Card className="mt-6 overflow-x-auto p-5">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="pb-2 font-medium">Jeu</th>
              <th className="pb-2 text-right font-medium">Parties</th>
              <th className="pb-2 text-right font-medium">7 jours</th>
              <th className="pb-2 text-right font-medium">Joueurs</th>
              <th className="pb-2 text-right font-medium">Score moyen</th>
              <th className="pb-2 text-right font-medium">Médian</th>
              <th className="pb-2 text-right font-medium">Record</th>
              <th className="pb-2 text-right font-medium">Moyen / record</th>
              <th className="pb-2 text-right font-medium">Durée moyenne</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-ink">
            {GAMES.map((g) => {
              const x = byId.get(g.id);
              if (!x) {
                return (
                  <tr key={g.id} className="border-t border-line-soft">
                    <td className="py-1.5 font-medium">{g.name}</td>
                    <td colSpan={8} className="py-1.5 text-muted">Pas encore joué.</td>
                  </tr>
                );
              }
              const ratio = g.better === "high" ? x.avgScore / x.record : x.record / Math.max(1, x.avgScore);
              const seconds = x.avgSeconds ?? (g.unit === "s" ? x.avgScore : null);
              return (
                <tr key={g.id} className="border-t border-line-soft">
                  <td className="py-1.5 font-medium">{g.name}</td>
                  <td className="py-1.5 text-right">{x.plays}</td>
                  <td className="py-1.5 text-right">{x.last7}</td>
                  <td className="py-1.5 text-right">{x.players}</td>
                  <td className="py-1.5 text-right">{scoreLabel(g, x.avgScore)}</td>
                  <td className="py-1.5 text-right">{scoreLabel(g, x.median)}</td>
                  <td className="py-1.5 text-right">{scoreLabel(g, x.record)}</td>
                  <td className="py-1.5 text-right">{Math.round(ratio * 100)} %</td>
                  <td className="py-1.5 text-right">{seconds === null ? "—" : `${mmss(seconds)}${x.timed < x.plays && g.unit !== "s" ? ` (${x.timed}/${x.plays})` : ""}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted [text-align:justify]">
          Seules les parties terminées avec un score sont comptées : une partie abandonnée ne laisse pas de trace. « Moyen / record » : un écart énorme (5 %) veut dire que le record est hors de portée du joueur ordinaire ; près de 100 %, que tout le monde fait pareil. La durée n&apos;est connue que pour les parties jouées depuis que le jeu l&apos;enregistre (le nombre entre parenthèses) ; pour le démineur et le 2048, le score est déjà un temps. Le casse-briques ne compte que ses parties depuis le rééquilibrage.
        </p>
      </Card>

      <h2 className="mt-10 font-display text-lg font-extrabold text-ink">La courbe de difficulté : {curveGame.name}</h2>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {Object.keys(CURVES).map((id) => (
          <Link key={id} href={`/admin/arcade?jeu=${id}`} className={`rounded-full border px-3 py-1 ${id === curveGame.id ? "border-primary text-primary" : "border-line-soft text-muted hover:text-ink"}`}>
            {gameById(id)!.name}
          </Link>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted [text-align:justify]">Pour ces jeux, chaque partie garde le {levelWord.toLowerCase()} atteint et sa durée : jusqu&apos;où l&apos;on va, et où l&apos;on s&apos;arrête.</p>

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
              <p className="text-sm text-muted">{levelWord} médian atteint</p>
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
                    <span className="w-20 shrink-0 text-muted">{levelWord} {r.level}</span>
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
                  <th className="pb-2 text-right font-medium">{levelWord}</th>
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
                    <td className="py-1.5 text-right">{nf.format(g.score)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {curveGame.id === "casse-briques" && (
        <>
      <h2 className="mt-8 font-display text-lg font-extrabold text-ink">Les réglages actuels</h2>
      <Card className="mt-3 p-5 text-sm text-muted [text-align:justify]">
        Bille à {TUNING.speedStart} px/s au niveau 1, +{TUNING.speedPerLevel} par niveau (plafond {TUNING.speedMax}) ; chaque brique cassée l&apos;accélère de {Math.round((TUNING.hitBoost - 1) * 1000) / 10} % (jusqu&apos;à ×{TUNING.hitCap}) ; raquette de {TUNING.paddleStart} px, −{TUNING.paddlePerLevel} par niveau (minimum {TUNING.paddleMin}) ; {TUNING.rowsStart} rangées de briques au départ, une de plus par niveau ; une capsule tombe d&apos;une brique cassée sur {Math.round(1 / TUNING.dropChance)} environ. Ces nombres sont dans <code>TUNING</code> (breakout.ts) ; <code>npx tsx scripts/breakout-curve.ts</code> en donne la courbe simulée avant de jouer.
      </Card>
        </>
      )}
    </Container>
  );
}
