import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { duelRecords, headToHead, listMyDuels, type DuelView } from "@/modules/duel/data/duels";
import { DUEL_GAMES } from "@/modules/duel/domain/engine";
import { listMembers } from "@/modules/members/data/members";
import { Stage } from "../Stage";
import { NewDuel } from "./NewDuel";

export const metadata: Metadata = { title: "Duel" };
export const dynamic = "force-dynamic";

const CREAM = "#f6ead2";
const GOLD = "#f0b84a";

/** Ce que dit la ligne d'un duel, pour celui qui la lit. */
function line(d: DuelView): { text: string; hot: boolean } {
  if (d.status === "invited") return d.side === "guest" ? { text: `${d.opponent.name} te défie : à toi de répondre`, hot: true } : { text: `En attente de ${d.opponent.name}`, hot: false };
  if (d.status === "declined") return { text: `${d.opponent.name} a refusé`, hot: false };
  if (d.status === "playing") return d.myTurn ? { text: "À toi de jouer", hot: true } : { text: `${d.opponent.name} réfléchit`, hot: false };
  return { text: d.result === "won" ? "Gagné" : d.result === "lost" ? "Perdu" : "Match nul", hot: false };
}

function Row({ d }: { d: DuelView }) {
  const l = line(d);
  return (
    <li>
      <Link
        href={`/jeux/duel/${d.id}`}
        className="flex items-center gap-3 rounded-2xl border p-3 transition hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ borderColor: l.hot ? GOLD : "#6b3b33", background: l.hot ? "rgba(240,184,74,.14)" : "rgba(0,0,0,.28)", outlineColor: GOLD, color: CREAM }}
      >
        <span className="min-w-0 flex-1">
          <b className="block font-display text-lg uppercase tracking-wide">
            {d.gameName} · {d.opponent.name}
          </b>
          <span className="text-sm" style={{ color: l.hot ? GOLD : "#d9c9a8" }}>
            {l.text}
          </span>
        </span>
        <span aria-hidden style={{ color: GOLD }}>
          ›
        </span>
      </Link>
    </li>
  );
}

/** Les duels : les parties à deux, coup par coup, qui se jouent sur deux téléphones. */
export default async function DuelHub() {
  const me = (await getSession())!.member.id;
  const [duels, members, records, versus] = await Promise.all([listMyDuels(me), listMembers(), duelRecords(), headToHead(me)]);
  const waiting = duels.filter((d) => d.myTurn);
  const others = duels.filter((d) => !d.myTurn && (d.status === "playing" || d.status === "invited"));
  const finished = duels.filter((d) => d.status === "done" || d.status === "declined").slice(0, 10);
  const games = Object.entries(DUEL_GAMES).map(([id, g]) => ({ id, ...g }));

  return (
    <Container size="sm">
      <Link href="/jeux/arene" className="-mt-6 inline-block py-1 text-sm font-medium text-muted hover:text-ink sm:mt-0">
        ← L’arène
      </Link>
      <div className="relative mt-1 overflow-hidden rounded-[2rem] border" style={{ background: "linear-gradient(180deg, #1b1214 0%, #2a1719 100%)", borderColor: "#5a2f2b", color: CREAM, colorScheme: "dark" }}>
        <Stage />
        <div className="grid gap-6 px-4 pb-6 sm:px-6">
          <div>
            <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide" style={{ color: GOLD, textShadow: "0 0 24px rgba(240,184,74,.35)" }}>
              Duel
            </h1>
            <p className="mt-2 max-w-prose text-base" style={{ color: "#d9c9a8" }}>
              Une partie à deux, coup par coup, chacun sur son téléphone. Pas besoin d’être là en même temps : l’autre est prévenu quand c’est à lui.
            </p>
          </div>

          {waiting.length > 0 && (
            <section aria-label="À toi">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
                À toi
              </h2>
              <ul className="grid gap-2">{waiting.map((d) => <Row key={d.id} d={d} />)}</ul>
            </section>
          )}
          {others.length > 0 && (
            <section aria-label="En cours">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
                En cours
              </h2>
              <ul className="grid gap-2">{others.map((d) => <Row key={d.id} d={d} />)}</ul>
            </section>
          )}

          <section aria-label="Défier quelqu’un">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
              Défier quelqu’un
            </h2>
            <NewDuel
              games={games}
              members={members.filter((m) => m.id !== me).map((m) => ({ id: m.id, name: m.name }))}
              records={Object.fromEntries(records)}
              versus={Object.fromEntries(versus)}
              mine={Object.fromEntries(games.flatMap((g) => (records.has(`${g.id}:${me}`) ? [[g.id, records.get(`${g.id}:${me}`)!]] : [])))}
            />
          </section>

          {finished.length > 0 && (
            <section aria-label="Terminés">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
                Terminés
              </h2>
              <ul className="grid gap-2">{finished.map((d) => <Row key={d.id} d={d} />)}</ul>
            </section>
          )}
        </div>
      </div>
    </Container>
  );
}
