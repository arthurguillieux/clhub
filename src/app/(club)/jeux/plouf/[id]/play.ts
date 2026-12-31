import { askAs, isDirect, onTold } from "@/core/presence/link";
import { HIGH, WIDE } from "@/modules/plouf/domain/ground";
import { Round, type Said } from "@/modules/plouf/domain/round";
import { View } from "@/modules/plouf/domain/view";
import { stateOf, type Room, type State, type Told } from "@/modules/plouf/domain/wire";
import * as noise from "@/modules/plouf/engine/noise";
import { createStage } from "@/modules/plouf/engine/stage";

/** What the page is told as it goes. */
export interface Ears {
  room(room: Room): void;
  say(text: string, ms?: number): void;
  /** Soaked, and so outside; may they put a balloon, or throw one? */
  hand(out: boolean, ready: boolean): void;
  /** The game is over, or has forgotten me. */
  gone(): void;
}
export interface Playing {
  steer(x: number, y: number): void;
  press(): void;
  stop(): void;
}
const URL = "/api/jeux/plouf";
const STEP = 1 / 60;
/** How often my place is said: running, standing, in the lobby; and without a line, when everything is asked for. */
const SAYS_MS = { runs: 110, stands: 380, waits: 4000, asks: 130, asksWaiting: 1500 };

/** Runs a game on this page, from the lobby to the crown. */
export function play(host: HTMLElement, id: string, me: string, first: Room, ears: Ears): Playing {
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const stage = createStage(host, { still, touch: matchMedia("(pointer:coarse)").matches });
  let room = first;
  let view = new View(-1, false);
  let last: { s: State; n: number } | null = null;
  /** When the round begins, on this page's clock. */
  let begins = 0;
  let counted = 0;
  let was = "";
  const isTall = () => host.clientWidth < host.clientHeight * 0.95;
  const isOn = () => room.phase === "count" || room.phase === "play";
  const seat = () => (isOn() ? room.playing.findIndex((s) => s.member === me) : -1);
  const snow = () => room.terrain === "neige";

  function look() {
    // Waiting: everyone at their place, on a ground that is only there to be seen.
    if (room.phase === "lobby") {
      const R = new Round(WIDE, HIGH, 7, room.seats.map(() => 0));
      view = new View(-1, isTall());
      view.take(stateOf(R, []));
      return stage.set(view, room.terrain, room.seats);
    }
    if (last) {
      view = new View(seat(), isTall());
      view.take({ ...last.s, e: [] }, last.n);
    }
    stage.set(view, room.terrain, room.playing);
  }
  function hears(next: Room) {
    const [was, before] = [room.phase, room];
    room = next;
    ears.room(next);
    const begun = isOn() && was !== "count" && was !== "play";
    if (begun) {
      last = null;
      view = new View(seat(), isTall());
      stage.set(view, room.terrain, room.playing);
      if (seat() < 0) ears.say("Tu arrives en pleine manche : tu joues à la prochaine.", 3600);
    }
    if (next.phase === "count") [begins, counted] = [performance.now() + next.wait, 0];
    if (next.phase === "play" && was === "count" && !counted) [begins, counted] = [performance.now(), 1];
    if (next.phase === "end" && was === "play" && next.winner !== null && next.playing[next.winner]?.member === me) noise.win();
    if (next.phase === "lobby" && (was !== "lobby" || next.terrain !== before.terrain || next.seats.length !== before.seats.length || next.seats.some((s, i) => s.name !== before.seats[i]!.name))) look();
  }
  function sees(s: State, n: Record<string, number>) {
    if (room.phase === "lobby") return;
    last = { s, n: n[me] ?? 0 };
    view.take(s, last.n);
  }
  const answers = (a: { room: Room; s?: State; n?: Record<string, number> }) => {
    hears(a.room);
    if (a.s) sees(a.s, a.n ?? {});
  };

  function happens(e: Said) {
    const mine = "p" in e && e.p === seat();
    stage.hear(e);
    if (e.k === "burst") noise.splash(snow());
    if (e.k === "crate") noise.crack();
    if ((e.k === "drop" || e.k === "throw") && !mine) noise.drop();
    if (e.k === "bonus" && mine) {
      noise.bonus();
      ears.say([snow() ? "Une boule de plus" : "Un ballon de plus", snow() ? "Tes boules éclatent plus loin" : "Tes ballons éclaboussent plus loin", "Tu cours plus vite", "Une bouée : elle te protège une fois"][e.b]!);
    }
    if (e.k === "buoy" && mine) ears.say("Ta bouée t'a protégé !");
    if (e.k === "soaked") {
      noise.soaked();
      if (mine && !view.over) ears.say(snow() ? "De la neige partout ! Du bord, tu peux encore lancer." : "Plouf ! Du bord, tu peux encore lancer.", 3400);
    }
    if (e.k === "flood") {
      noise.flood();
      ears.say(snow() ? "La glace fond : tout le monde au milieu !" : "La fontaine déborde : tout le monde au milieu !", 2600);
    }
  }

  // ───────── What the club is told ─────────

  let flying = 0;
  let saidAt = 0;
  let way = "";
  async function tells(all: boolean) {
    const hand = room.phase === "play" ? view.hand() : null;
    flying++;
    saidAt = performance.now();
    const res = await askAs(URL, { game: id, hand, all });
    flying--;
    if (stopped || !res) return;
    if (res.status === 404) return ears.gone();
    if (res.status === 200) {
      const a = (await res.json()) as Parameters<typeof answers>[0];
      if (!stopped && (!isDirect() || (!last && room.phase !== "lobby"))) answers(a);
    }
  }
  function maybeTells(now: number) {
    if (document.hidden) return;
    const p = view.mySelf;
    const playing = room.phase === "play" && !!p;
    const all = !isDirect() || (!last && room.phase !== "lobby");
    const goes = playing ? [p.dx, p.dy].join() : "";
    const turns = goes !== way;
    const waits = !isDirect() ? (isOn() ? SAYS_MS.asks : SAYS_MS.asksWaiting) : playing ? (p.dx || p.dy ? SAYS_MS.runs : SAYS_MS.stands) : all ? 600 : SAYS_MS.waits;
    if (playing && (view.pressing || turns) ? flying < 4 : flying < 1 && now - saidAt > waits) {
      way = goes;
      void tells(all);
    }
  }

  // ───────── Each picture ─────────

  let before = 0;
  let late = 0;
  let raf = 0;
  let stopped = false;
  const stick = { x: 0, y: 0 };
  function frame(ms: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.25, (ms - before) / 1000 || 0.016);
    before = ms;
    if (counted < 4 && isOn()) {
      const left = Math.ceil((begins - ms) / 1000);
      // 3, 2, 1, then the cry; `counted` says up to where it has been called.
      const step = left > 0 ? Math.max(0, 4 - left) : 4;
      if (step > counted && (room.phase === "play" || step < 4)) {
        counted = step;
        ears.say(step < 4 ? String(4 - step) : snow() ? "À vos boules !" : "Plouf !", step < 4 ? 800 : 900);
        noise.tick(step === 4);
      }
    }
    if (room.phase === "play") {
      view.steer(stick.x, stick.y);
      for (late = Math.min(0.25, late + dt); late >= STEP; late -= STEP) view.step(STEP);
    }
    for (const e of view.said.splice(0)) happens(e);
    const p = view.mySelf;
    const [out, ready] = [!!p?.out, !(p?.out && p.wait > 0)];
    if (was !== `${out},${ready}`) ears.hand(out, ready);
    was = `${out},${ready}`;
    maybeTells(ms);
    stage.draw(ms / 1000, Math.min(0.05, dt));
  }

  const watch = new ResizeObserver(() => {
    if (view.tall !== isTall()) look();
    stage.resize();
  });
  watch.observe(host);
  const deaf = onTold<Told>("plouf", (m) => {
    if (m.id !== id) return;
    if (m.s) sees(m.s, m.n);
    else hears(m.room);
  });
  if (isOn()) begins = performance.now() + room.wait;
  if (room.phase === "play") counted = 4;
  look();
  raf = requestAnimationFrame(frame);

  return {
    steer: (x, y) => void Object.assign(stick, { x, y }),
    press() {
      if (room.phase === "play" && view.drop()) noise.drop();
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      deaf();
      noise.sleep();
      stage.dispose();
    },
  };
}
