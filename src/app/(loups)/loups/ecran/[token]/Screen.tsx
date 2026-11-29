"use client";

import { useEffect, useRef, useState } from "react";
import { WINNER_LABELS, phaseLabel } from "@/modules/loups/domain/game";
import type { ScreenView } from "@/modules/loups/views";
import { screenAction } from "../../actions";
import { CardFace, Reveal } from "../../Card";

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * The room's screen, in the club's look: the table (the dead struck out, their card shown), the cards still in play, the
 * time of the game, the QR code when the CLHUB deals. The light goes at night. A revealed card turns
 * over in the middle for a moment.
 */
export function Screen({ token, initial, qrSvg }: { token: string; initial: ScreenView; qrSvg: string }) {
  const [view, setView] = useState(initial);
  const [offset] = useState(() => initial.now - Date.now());
  const [now, setNow] = useState(() => Date.now());
  const seenReveal = useRef(initial.reveal?.at ?? 0);
  const [reveal, setReveal] = useState<{ card: NonNullable<ScreenView["reveal"]>; shownAt: number } | null>(null);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await screenAction(token);
        if (next) setView(next);
      } catch {
        // The next round will do.
      }
    }, 2000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [token]);

  // A card the meneur reveals turns over here for 14 s; « Retirer » takes it away at once. The time is
  // counted on the screen's clock: each poll brings a new `view.reveal` object, which used to cancel a
  // timer and leave the card up for good.
  useEffect(() => {
    if (!view.reveal) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the server's reveal
      setReveal(null);
      return;
    }
    if (view.reveal.at <= seenReveal.current) return;
    seenReveal.current = view.reveal.at;
    setReveal({ card: view.reveal, shownAt: Date.now() });
  }, [view.reveal]);
  const shown = reveal && now - reveal.shownAt < 14_000 ? reveal.card : null;

  const started = view.startedAt !== null && view.status !== "setup";
  const elapsed = started ? (view.endedAt ?? now + offset) - view.startedAt! : 0;
  const alive = view.seats.filter((s) => s.alive);
  const dead = view.seats.filter((s) => !s.alive).sort((a, b) => (a.deathOrder ?? 99) - (b.deathOrder ?? 99));
  const night = view.status === "playing" && view.night;
  const cols = view.seats.length > 14 ? 3 : 2;
  const kicker =
    view.status === "setup" ? "La partie se prépare" : view.status === "dealing" ? "Les cartes sont distribuées" : view.status === "done" ? "Partie terminée" : night ? "Fermez les yeux" : "Le village se réveille";

  return (
    <div className={`lg-screen ${night ? "is-night" : ""}`} onDoubleClick={() => void document.documentElement.requestFullscreen?.().catch(() => undefined)}>
      <div className="flex h-full flex-col px-[3.4cqw] pt-[2.6cqw] pb-[2.4cqw]">
        <header className="flex items-end justify-between gap-[2cqw]">
          <div>
            <p className="lg-screen-title text-[1.7cqw] text-muted">
              LE CL<span className="glow-text-primary text-primary">HUB</span> · Une soirée jeux
            </p>
            <h1 className="lg-screen-title mt-[0.4cqw] text-[5.6cqw]">Loups-garous</h1>
            <p className={`lg-screen-pill mt-[0.9cqw] text-[1.7cqw] ${view.status === "done" ? "is-done" : ""}`}>{kicker}</p>
          </div>
          <div className="flex items-center gap-[1.6cqw] text-right">
            {night && <span className="lg-screen-moon" aria-hidden />}
            <div>
              {view.status === "playing" && <p className="lg-screen-title text-[3.6cqw]">{phaseLabel(view.turn)}</p>}
              {started && <p className="mt-[0.3cqw] text-[2.2cqw] font-semibold text-muted tabular-nums">{clock(elapsed)}</p>}
            </div>
            {view.dealMode === "app" && view.status !== "done" && (
              <div className="lg-screen-panel lg-screen-qr ml-[1cqw] flex items-center gap-[1.2cqw] p-[0.9cqw]">
                <p className="lg-screen-title pl-[0.4cqw] text-left text-[1.5cqw]">
                  Ta carte
                  <br />
                  <span className="text-[0.75em] font-semibold text-muted">sur ton téléphone</span>
                </p>
                <div className="w-[8cqw] shrink-0 rounded-[0.6cqw] bg-white p-[0.45cqw] [&>svg]:block [&>svg]:h-full [&>svg]:w-full" aria-label="QR code de la partie" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              </div>
            )}
          </div>
        </header>

        <div className="mt-[2cqw] grid min-h-0 flex-1 grid-cols-[1.75fr_1fr] gap-[2cqw]">
          <section className="lg-screen-panel min-h-0 px-[2cqw] py-[1.6cqw]">
            <p className="lg-screen-caps text-[1.2cqw] text-muted">
              La table · {alive.length} en vie{dead.length ? ` · ${dead.length} ${dead.length > 1 ? "morts" : "mort"}` : ""}
            </p>
            <ul className={`mt-[0.8cqw] grid gap-x-[2cqw] ${cols === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {[...alive, ...dead].map((s) => (
                <li key={s.id} className={`lg-screen-seat flex items-center gap-[1cqw] py-[0.55cqw] ${s.alive ? "" : "is-dead"}`}>
                  {!s.alive && s.role ? (
                    <CardFace role={s.role} art={view.art} className="w-[2.6cqw] shrink-0 text-[0.32cqw]" />
                  ) : (
                    <span className="flex w-[2.6cqw] shrink-0 justify-center text-[1.6cqw] text-accent">{s.alive ? <i className="lg-screen-dot" /> : "✝"}</span>
                  )}
                  <span className="min-w-0">
                    <span className="lg-screen-seat-name block truncate text-[2.2cqw] font-semibold">{s.name}</span>
                    {!s.alive && s.roleName && <span className="lg-screen-caps block text-[1cqw] text-accent">{s.roleName}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <aside className="min-h-0">
            <div className="lg-screen-panel max-h-full overflow-hidden px-[2cqw] py-[1.6cqw]">
              <p className="lg-screen-caps text-[1.2cqw] text-muted">Encore en jeu</p>
              <ul className={`mt-[0.8cqw] grid gap-y-[0.35cqw] ${view.cardsLeft.length > 11 ? "grid-cols-2 gap-x-[1.6cqw] text-[1.3cqw]" : "text-[1.7cqw]"}`}>
                {view.cardsLeft.map((c) => (
                  <li key={c.id} className="flex items-baseline justify-between gap-[1cqw]">
                    <span>{c.name}</span>
                    <span className="lg-screen-title text-primary tabular-nums">× {c.count}</span>
                  </li>
                ))}
              </ul>
              {view.spare > 0 && <p className="mt-[0.6cqw] text-[1.1cqw] text-muted">dont {view.spare === 1 ? "une carte restée" : `${view.spare} cartes restées`} face cachée</p>}
            </div>
          </aside>
        </div>
      </div>

      {view.status === "done" && view.winner && !shown && (
        <div className="lg-screen-veil">
          <p className="lg-screen-caps text-[2cqw] text-[#8f8fa8]">{started ? `Partie terminée · ${clock(elapsed)}` : "Partie terminée"}</p>
          <p className={`lg-screen-title lg-screen-win lg-rise text-center text-[7cqw] leading-none ${view.winner === "loups" || view.winner === "loupblanc" ? "is-wolves" : ""}`}>{WINNER_LABELS[view.winner]}</p>
        </div>
      )}
      {shown && <Reveal key={shown.at} name={shown.name} role={shown.role} art={view.art} big />}
    </div>
  );
}
