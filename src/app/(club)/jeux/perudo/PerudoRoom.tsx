"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { TableView } from "@/modules/perudo/data/tables";
import { countFace, minimumBid, validBid } from "@/modules/perudo/domain/perudo";
import { Die } from "./Dice";
import { answerAction, leaveAction, moveAction, rematchAction, removeAction, startAction, type PerudoActionState } from "./actions";

const GOLD = "#f0b84a";
const CREAM = "#f6ead2";
const MUTED = "#d9c9a8";
const LINE = "#6b3b33";

export type RoomView = Omit<TableView, "updatedAt">;

const btn = "min-h-11 rounded-full px-5 text-sm font-bold uppercase tracking-wide transition active:translate-y-px disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2";
const gold = { background: GOLD, color: "#2a1719", outlineColor: GOLD } as const;
const ghost = { background: "rgba(0,0,0,.35)", color: CREAM, border: `1px solid ${LINE}`, outlineColor: GOLD } as const;
const danger = { background: "#c23a30", color: CREAM, outlineColor: GOLD } as const;

const faceName = (f: number) => (f === 1 ? "as" : String(f));
const dice = (n: number) => `${n} dé${n > 1 ? "s" : ""}`;
const ANSWER: Record<string, string> = { host: "Hôte", invited: "Invité, pas encore répondu", joined: "Est à la table", declined: "Ne vient pas", left: "A quitté la table" };

/** L'annonce en cours, en toutes lettres : « 4 dés de 5 » (les as comptent comme jokers). */
function BidLine({ qty, face }: { qty: number; face: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <b className="font-display text-3xl tabular-nums">{qty}</b>
      <span aria-hidden>×</span>
      <Die value={face} size={34} />
      <span className="sr-only">{`${qty} dés de ${faceName(face)}`}</span>
    </span>
  );
}

/** Mes choix pour annoncer. Remontée avec une clé quand l'annonce change, pour repartir de la surenchère la plus sage. */
function Controls({ bid, total, pending, who, onMove }: { bid: RoomView["game"] extends infer G ? (G extends { bid: infer B } ? B : never) : never; total: number; pending: boolean; who: string; onMove: (m: unknown) => void }) {
  const start = minimumBid(bid, total) ?? { qty: bid?.qty ?? 1, face: bid?.face ?? 2 };
  const [qty, setQty] = useState(start.qty);
  const [face, setFace] = useState(start.face);
  const [call, setCall] = useState<"dudo" | "calza" | null>(null);
  const ok = validBid(bid, { qty, face }, total);

  if (call && bid) {
    return (
      <div className="grid gap-3 rounded-2xl border p-3" style={{ borderColor: GOLD, background: "rgba(240,184,74,.08)" }}>
        <p className="text-sm" style={{ color: CREAM }}>
          {call === "dudo" ? `Tu penses que ${who} bluffe : il n'y a pas ${qtyText(bid.qty, bid.face)} sur la table ?` : `Tu penses que ${who} a pile raison : il y a EXACTEMENT ${qtyText(bid.qty, bid.face)} ?`}
        </p>
        <p className="text-xs" style={{ color: MUTED }}>
          {call === "dudo" ? "Si l'annonce tient, tu perds un dé. Sinon c'est lui." : "Si c'est exact, tu gagnes un dé (cinq au plus). Sinon tu en perds un."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} style={danger} disabled={pending} onClick={() => onMove({ t: call })}>
            {call === "dudo" ? "Oui, dudo !" : "Oui, calza !"}
          </button>
          <button type="button" className={btn} style={ghost} onClick={() => setCall(null)}>
            Non, je réfléchis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-center gap-3">
        <button type="button" className={`${btn} !px-0 w-11`} style={ghost} aria-label="Un dé de moins" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
          −
        </button>
        <output className="min-w-16 text-center font-display text-3xl font-extrabold tabular-nums" aria-label="Quantité annoncée">
          {qty}
        </output>
        <button type="button" className={`${btn} !px-0 w-11`} style={ghost} aria-label="Un dé de plus" disabled={qty >= total} onClick={() => setQty(qty + 1)}>
          +
        </button>
      </div>
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Valeur annoncée">
        {[1, 2, 3, 4, 5, 6].map((f) => (
          <button key={f} type="button" aria-label={f === 1 ? "Valeur : as (joker)" : `Valeur ${f}`} aria-pressed={face === f} onClick={() => setFace(f)} className="rounded-xl p-1 focus-visible:outline-2" style={{ background: face === f ? "rgba(240,184,74,.25)" : "transparent", outline: face === f ? `2px solid ${GOLD}` : "2px solid transparent", outlineColor: GOLD }}>
            <Die value={f} size={38} />
          </button>
        ))}
      </div>
      <p className="text-center text-sm" style={{ color: ok ? MUTED : "#ff9b8a" }}>
        {ok ? `Tu annonces : au moins ${qtyText(qty, face)}.` : bid ? "Il faut dépasser l'annonce : plus de dés, ou autant mais une valeur plus haute." : "On n'ouvre pas la manche sur des as."}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={btn} style={gold} disabled={!ok || pending} onClick={() => onMove({ t: "bid", qty, face })}>
          Annoncer
        </button>
        {bid && (
          <>
            <button type="button" className={btn} style={danger} disabled={pending} onClick={() => setCall("dudo")}>
              Dudo !
            </button>
            <button type="button" className={btn} style={ghost} disabled={pending} onClick={() => setCall("calza")}>
              Calza !
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const qtyText = (qty: number, face: number) => `${qty} dé${qty > 1 ? "s" : ""} de ${face === 1 ? "as" : face}`;

/** Une table de Perudo, vue par l'un de ses joueurs. Elle se rafraîchit toute seule quand quelqu'un joue. */
export function PerudoRoom({ view }: { view: RoomView }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (view.status === "done") return;
    let stop = false;
    const check = async () => {
      if (stop || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/perudo/${view.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const { version } = (await res.json()) as { version?: number };
        if (!stop && typeof version === "number" && version !== view.version) router.refresh();
      } catch {
        /* hors ligne : on redemande plus tard */
      }
    };
    const timer = window.setInterval(check, 2500);
    document.addEventListener("visibilitychange", check);
    return () => {
      stop = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [view.id, view.version, view.status, router]);

  const run = (fn: () => Promise<PerudoActionState>) =>
    start(async () => {
      const r = await fn();
      setError(r.status === "error" ? r.message : null);
      router.refresh();
    });

  const g = view.game;
  const seated = view.players.filter((p) => p.seat !== null).sort((a, b) => a.seat! - b.seat!);
  const nameAt = (seat: number) => seated.find((p) => p.seat === seat)?.name ?? "Quelqu'un";
  const left = view.myAnswer === "left";

  let headline: string;
  if (view.status === "lobby") {
    headline = view.isHost ? "Ta table de Perudo" : view.myAnswer === "invited" ? `${view.hostName} t'invite au Perudo` : view.myAnswer === "joined" ? "Tu es à la table" : "Tu ne viens pas à cette table";
  } else if (view.status === "playing") {
    headline = left ? "Tu as quitté la table" : g?.myTurn ? (g.bid ? "À toi : surenchérir ou contester" : "À toi d'ouvrir la manche") : g ? `${nameAt(g.turn)} réfléchit…` : "Table en cours";
  } else {
    headline = view.result === "won" ? "Dernier en vie : tu gagnes !" : view.result === "lost" ? `${view.winnerName ?? "Quelqu'un"} remporte la partie` : "Partie terminée";
  }

  const last = g?.last;

  return (
    <div className="rounded-[2rem] border p-4 sm:p-6" style={{ background: "linear-gradient(180deg, #1b1214 0%, #2a1719 100%)", borderColor: "#5a2f2b", color: CREAM, colorScheme: "dark" }}>
      <p className="text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
        Perudo · {view.players.filter((p) => p.answer !== "declined" || view.status === "lobby").length} joueurs
      </p>
      <h1 className="mt-1 font-display text-3xl font-extrabold uppercase leading-tight tracking-wide" style={{ color: GOLD }} role="status" aria-live="polite" data-testid="perudo-headline">
        {headline}
      </h1>

      <ul className="mt-4 grid gap-2" aria-label="Les joueurs">
        {view.players.map((p) => {
          const turn = view.status === "playing" && g !== null && p.seat === g.turn && !g.over;
          const out = view.status !== "lobby" && (p.dice === 0 || p.answer === "left" || p.answer === "declined");
          return (
            <li key={p.memberId} className="flex items-center gap-3 rounded-2xl border p-3" style={{ borderColor: turn ? GOLD : LINE, background: turn ? "rgba(240,184,74,.14)" : "rgba(0,0,0,.25)", opacity: out ? 0.55 : 1 }}>
              <span className="min-w-0 flex-1">
                <b className={`font-display text-lg uppercase tracking-wide ${out ? "line-through" : ""}`}>
                  {p.name}
                  {p.me ? " (toi)" : ""}
                </b>
                <span className="block text-sm" style={{ color: MUTED }}>
                  {view.status === "lobby" ? ANSWER[p.answer] : out ? (p.answer === "left" ? "A quitté la table" : p.answer === "declined" ? "Pas à la table" : "Éliminé") : turn ? "À lui de jouer" : `${dice(p.dice ?? 0)}`}
                </span>
              </span>
              {view.status !== "lobby" && !out && p.dice !== null && (
                <span className="flex gap-0.5" aria-hidden>
                  {Array.from({ length: p.dice }, (_, i) => (
                    <span key={i} className="block size-3 rounded-sm" style={{ background: CREAM }} />
                  ))}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {view.status === "lobby" && (
        <p className="mt-3 text-sm" style={{ color: MUTED }}>
          {view.isHost ? "Lance la partie quand ceux qui viennent sont là : ceux qui n'ont pas répondu seront laissés de côté. De 2 à 4 joueurs." : "Chacun lance ses cinq dés en secret : on annonce combien de dés d'une valeur il y a sur toute la table, ou on conteste. Les as sont des jokers."}
        </p>
      )}

      {view.status !== "lobby" && g && !left && (
        <>
          <section className="mt-5" aria-label="Tes dés">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
              Tes dés · {g.total} sur la table
            </h2>
            <div className="flex flex-wrap justify-center gap-2 rounded-2xl p-3" style={{ background: "rgba(0,0,0,.3)" }}>
              {g.myDice.length ? g.myDice.map((v, i) => <Die key={i} value={v} size={46} lit={g.bid !== null && (v === g.bid.face || (g.bid.face !== 1 && v === 1))} />) : <span className="text-sm" style={{ color: MUTED }}>Tu n’as plus de dé.</span>}
            </div>
            {g.bid && g.myDice.length > 0 && (
              <p className="mt-1 text-center text-xs" style={{ color: MUTED }}>
                Dans ton gobelet : {countFace([g.myDice], g.bid.face)} pour l’annonce.
              </p>
            )}
          </section>

          {!g.over && (
            <section className="mt-5" aria-label="L'annonce en cours">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
                {g.bid ? `Annonce de ${g.bid.seat === g.seat ? "toi" : nameAt(g.bid.seat)}` : "Pas encore d'annonce"}
              </h2>
              {g.bid && (
                <div className="flex justify-center rounded-2xl p-3" style={{ background: "rgba(0,0,0,.3)" }} data-testid="perudo-bid">
                  <BidLine qty={g.bid.qty} face={g.bid.face} />
                </div>
              )}
              {g.myTurn && (
                <div className="mt-3">
                  <Controls key={`${g.round}-${g.bid?.qty ?? 0}-${g.bid?.face ?? 0}`} bid={g.bid} total={g.total} pending={pending} who={g.bid ? nameAt(g.bid.seat) : ""} onMove={(m) => run(() => moveAction(view.id, m))} />
                </div>
              )}
            </section>
          )}
        </>
      )}

      {last && (
        <section className="mt-5 rounded-2xl border p-3" style={{ borderColor: LINE, background: "rgba(0,0,0,.25)" }} aria-label="La manche précédente" data-testid="perudo-last">
          <h2 className="text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
            Manche {last.round}
          </h2>
          <p className="mt-1 text-sm">
            {nameAt(last.caller)} a dit « {last.kind === "dudo" ? "Dudo" : "Calza"} » sur l’annonce de {nameAt(last.bidder)} ({qtyText(last.bid.qty, last.bid.face)}). Il y en avait <b>{last.count}</b>{" "}
            {last.kind === "dudo" ? (last.correct ? `: l'annonce tenait, ${nameAt(last.loser!)} perd un dé.` : `: c'était un bluff, ${nameAt(last.loser!)} perd un dé.`) : last.correct ? `: pile ! ${nameAt(last.gainer!)} gagne un dé.` : `: raté, ${nameAt(last.loser!)} perd un dé.`}
          </p>
          <ul className="mt-2 grid gap-1.5">
            {last.dice.map((d, seat) =>
              d.length ? (
                <li key={seat} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 truncate text-xs" style={{ color: MUTED }}>
                    {nameAt(seat)}
                  </span>
                  <span className="flex flex-wrap gap-1">
                    {d.map((v, i) => (
                      <Die key={i} value={v} size={26} lit={v === last.bid.face || (last.bid.face !== 1 && v === 1)} dim={!(v === last.bid.face || (last.bid.face !== 1 && v === 1))} />
                    ))}
                  </span>
                </li>
              ) : null,
            )}
          </ul>
        </section>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {view.status === "lobby" && view.isHost && (
          <>
            <button type="button" className={btn} style={gold} disabled={pending || !view.players.some((p) => p.answer === "joined")} onClick={() => run(() => startAction(view.id))}>
              Lancer la partie
            </button>
            <button type="button" className={btn} style={ghost} disabled={pending} onClick={() => run(() => removeAction(view.id))}>
              Annuler la table
            </button>
          </>
        )}
        {view.status === "lobby" && view.myAnswer === "invited" && (
          <>
            <button type="button" className={btn} style={gold} disabled={pending} onClick={() => run(() => answerAction(view.id, true))}>
              Rejoindre la table
            </button>
            <button type="button" className={btn} style={ghost} disabled={pending} onClick={() => run(() => answerAction(view.id, false))}>
              Refuser
            </button>
          </>
        )}
        {view.status === "lobby" && view.myAnswer === "joined" && (
          <button type="button" className={btn} style={ghost} disabled={pending} onClick={() => run(() => leaveAction(view.id))}>
            Quitter la table
          </button>
        )}
        {view.status === "playing" && !left && !leaving && (
          <button type="button" className={btn} style={ghost} onClick={() => setLeaving(true)}>
            Quitter la table
          </button>
        )}
        {view.status === "playing" && !left && leaving && (
          <>
            <span className="text-sm" style={{ color: MUTED }}>
              Tes dés disparaissent, la partie continue sans toi.
            </span>
            <button type="button" className={btn} style={danger} disabled={pending} onClick={() => run(() => leaveAction(view.id))}>
              Oui, quitter
            </button>
            <button type="button" className={btn} style={ghost} onClick={() => setLeaving(false)}>
              Non, rester
            </button>
          </>
        )}
        {view.status === "done" && view.result !== null && (
          <button type="button" className={btn} style={gold} disabled={pending} onClick={() => run(() => rematchAction(view.id))}>
            Rejouer avec les mêmes
          </button>
        )}
        {(view.status === "done" || left || (view.status === "lobby" && view.myAnswer === "declined")) && (
          <button type="button" className={btn} style={ghost} disabled={pending} onClick={() => run(() => removeAction(view.id))}>
            Retirer cette partie de ma liste
          </button>
        )}
      </div>
      {error && (
        <p className="mt-3 text-sm font-bold" style={{ color: "#ff9b8a" }} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
