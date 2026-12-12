import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { duelRecords, headToHead, listMyDuels, type DuelView } from "@/modules/duel/data/duels";
import { DUEL_GAMES } from "@/modules/duel/domain/engine";
import { listMembers } from "@/modules/members/data/members";
import { listMyTables, type TableView } from "@/modules/perudo/data/tables";
import { Stage } from "../Stage";
import { NewDuel } from "./NewDuel";

export const metadata: Metadata = { title: "Duel" };
export const dynamic = "force-dynamic";

const CREAM = "#f6ead2";
const GOLD = "#f0b84a";

/** Une ligne de la liste : un duel ou une table de Perudo, avec ce qu'elle dit à celui qui la lit. */
interface Item {
  key: string;
  href: string;
  title: string;
  text: string;
  /** Ça attend quelque chose de moi. */
  hot: boolean;
  bucket: "waiting" | "running" | "finished";
}

function duelItem(d: DuelView): Item {
  let text: string;
  let hot = false;
  if (d.status === "invited") [text, hot] = d.side === "guest" ? [`${d.opponent.name} te défie : à toi de répondre`, true] : [`En attente de ${d.opponent.name}`, false];
  else if (d.status === "declined") text = `${d.opponent.name} a refusé`;
  else if (d.status === "playing") [text, hot] = d.myTurn ? ["À toi de jouer", true] : [`${d.opponent.name} réfléchit`, false];
  else text = d.result === "won" ? "Gagné" : d.result === "lost" ? "Perdu" : "Match nul";
  return { key: `d-${d.id}`, href: `/jeux/duel/${d.id}`, title: `${d.gameName} · ${d.opponent.name}`, text, hot, bucket: d.myTurn ? "waiting" : d.status === "playing" || d.status === "invited" ? "running" : "finished" };
}

function tableItem(t: TableView): Item {
  const others = t.players.filter((p) => !p.me && p.answer !== "declined").map((p) => p.name);
  const turnName = t.game ? t.players.find((p) => p.seat === t.game!.turn)?.name : undefined;
  let text: string;
  if (t.status === "lobby") text = t.isHost ? "Tu attends les réponses, puis tu lances la partie" : t.myAnswer === "invited" ? `${t.hostName} t'invite : à toi de répondre` : "Tu es à la table, en attente du lancement";
  else if (t.status === "playing") text = t.myAnswer === "left" ? "Tu as quitté la table" : t.myTurn ? "À toi de jouer" : `${turnName ?? "Quelqu'un"} réfléchit`;
  else text = t.result === "won" ? "Gagné" : t.result === "lost" ? "Perdu" : "Terminé";
  return { key: `p-${t.id}`, href: `/jeux/perudo/${t.id}`, title: `Perudo · ${others.join(", ") || "table vide"}`, text, hot: t.myTurn && t.status !== "done", bucket: t.myTurn && t.status !== "done" ? "waiting" : t.status === "done" || t.myAnswer === "left" ? "finished" : "running" };
}

function Row({ item }: { item: Item }) {
  return (
    <li>
      <Link
        href={item.href}
        className="flex items-center gap-3 rounded-2xl border p-3 transition hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ borderColor: item.hot ? GOLD : "#6b3b33", background: item.hot ? "rgba(240,184,74,.14)" : "rgba(0,0,0,.28)", outlineColor: GOLD, color: CREAM }}
      >
        <span className="min-w-0 flex-1">
          <b className="block font-display text-lg uppercase tracking-wide">{item.title}</b>
          <span className="text-sm" style={{ color: item.hot ? GOLD : "#d9c9a8" }}>
            {item.text}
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
  const [duels, tables, members, records, versus] = await Promise.all([listMyDuels(me), listMyTables(me), listMembers(), duelRecords(), headToHead(me)]);
  const items = [...duels.map(duelItem), ...tables.map(tableItem)];
  const waiting = items.filter((i) => i.bucket === "waiting");
  const others = items.filter((i) => i.bucket === "running");
  const finished = items.filter((i) => i.bucket === "finished").slice(0, 10);
  const games = [...Object.entries(DUEL_GAMES).map(([id, g]) => ({ id, name: g.name, tagline: g.tagline, multi: false })), { id: "perudo", name: "Perudo", tagline: "Le dé menteur, de 2 à 4 joueurs : annonce, bluffe, ou conteste. Le dernier avec un dé gagne.", multi: true }];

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
              Des parties coup par coup, chacun sur son téléphone : à deux, ou jusqu’à quatre au Perudo. Pas besoin d’être là en même temps : on est prévenu quand c’est à soi.
            </p>
          </div>

          {waiting.length > 0 && (
            <section aria-label="À toi">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
                À toi
              </h2>
              <ul className="grid gap-2">{waiting.map((i) => <Row key={i.key} item={i} />)}</ul>
            </section>
          )}
          {others.length > 0 && (
            <section aria-label="En cours">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
                En cours
              </h2>
              <ul className="grid gap-2">{others.map((i) => <Row key={i.key} item={i} />)}</ul>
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
              <ul className="grid gap-2">{finished.map((i) => <Row key={i.key} item={i} />)}</ul>
            </section>
          )}
        </div>
      </div>
    </Container>
  );
}
