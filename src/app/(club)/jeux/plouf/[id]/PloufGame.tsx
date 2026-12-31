"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Room, Seat, Terrain } from "@/modules/plouf/domain/wire";
import { SEATS } from "@/modules/plouf/domain/ground";
import { mute, wake } from "@/modules/plouf/engine/noise";
import { useAwake } from "../../combat/useAwake";
import { arrangeAction, enterAction, inviteAction, launchAction, leaveAction, settleAction } from "../actions";
import { Rules } from "../Rules";
import type { Playing } from "./play";
import "./plouf.css";

/** The colours of the seats, as the ground shows them (engine/stage.js). */
const TEAM = ["#ff5a6e", "#3fa9ff", "#ffc53d", "#8ee05a", "#a874ff", "#3b3f5c"];
const QUIET = "plouf-muet";
const quiet = () => {
  try {
    return localStorage.getItem(QUIET) === "1";
  } catch {
    return false;
  }
};

export function PloufGame({ id, members }: { id: string; members: { id: string; name: string }[] }) {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<Playing | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [over, setOver] = useState(false);
  const [{ out, ready }, setHand] = useState({ out: false, ready: true });
  const [said, setSaid] = useState<{ text: string; n: number; ms: number } | null>(null);
  useAwake();

  useEffect(() => {
    let stopped = false;
    let entering = false;
    mute(quiet());
    async function come() {
      if (entering) return;
      entering = true;
      const [came, { play }] = await Promise.all([enterAction(id).catch(() => null), import("./play")]);
      entering = false;
      if (stopped) return;
      if (!came) return setOver(true);
      setMe(came.me);
      setRoom(came.room);
      game.current?.stop();
      game.current = play(host.current!, id, came.me, came.room, {
        room: setRoom,
        say: (text, ms = 1200) => setSaid((s) => ({ text, ms, n: (s?.n ?? 0) + 1 })),
        hand: (out, ready) => setHand({ out, ready }),
        // A phone put down too long: one comes back in by itself.
        gone: () => void come(),
      });
    }
    void come();
    return () => {
      stopped = true;
      game.current?.stop();
      game.current = null;
      void leaveAction(id);
    };
  }, [id]);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid((s) => (s?.n === said.n ? null : s)), said.ms);
    return () => clearTimeout(t);
  }, [said]);

  const phase = room?.phase ?? "lobby";
  const on = phase === "count" || phase === "play";
  const snow = room?.terrain === "neige";
  const plays = on && !!room?.playing.some((s) => s.member === me);

  useKeys(game, plays);
  useEffect(() => {
    if (on && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, [on]);

  if (over)
    return (
      <div className="plouf plouf-empty">
        <div className="plouf-card">
          <h1>Partie terminée</h1>
          <p>Tout le monde est rentré se sécher. Tu peux en ouvrir une autre.</p>
          <Link className="plouf-go" href="/jeux/plouf">
            Voir les parties
          </Link>
        </div>
      </div>
    );
  return (
    <div className="plouf" data-phase={phase} data-out={(plays && out) || undefined}>
      <div ref={host} className="plouf-stage" aria-hidden="true" />
      {room && phase !== "lobby" && <Chips room={room} me={me} />}
      <Tools />
      {room && phase === "lobby" && <Lobby id={id} room={room} me={me} members={members} />}
      {!room && <p className="plouf-say" data-on="1">On remplit les ballons…</p>}
      <p className="plouf-say" role="status" data-on={said ? "1" : undefined}>
        {said?.text}
      </p>
      {plays && (
        <>
          <p className="plouf-hint">Flèches pour courir, barre d’espace pour {out ? "lancer" : "poser"}</p>
          <Pad game={game} />
          <button
            type="button"
            className="plouf-go plouf-do"
            aria-disabled={!ready}
            onPointerDown={(e) => {
              e.preventDefault();
              wake();
              game.current?.press();
            }}
            onClick={(e) => e.detail === 0 && game.current?.press()}
          >
            {out ? (ready ? "Lancer" : "Encore un peu…") : snow ? "Poser une boule" : "Poser un ballon"}
          </button>
        </>
      )}
      {room && phase === "end" && <Result id={id} room={room} me={me} />}
    </div>
  );
}

// ───────── Around the ground ─────────

function Chips({ room, me }: { room: Room; me: string | null }) {
  return (
    <ul className="plouf-who">
      {room.playing.map((s, i) => (
        <li key={s.member ?? s.name} style={{ "--c": TEAM[i] } as React.CSSProperties}>
          <b>{s.member === me ? "Toi" : s.name.split(" ")[0]}</b>
          {s.crowns > 0 && <span aria-label={`${s.crowns} ${s.crowns > 1 ? "manches gagnées" : "manche gagnée"}`}>{"★".repeat(Math.min(5, s.crowns))}</span>}
        </li>
      ))}
    </ul>
  );
}
function Tools() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once the page is there: the server can't know
    setOff(quiet());
  }, []);
  return (
    <div className="plouf-tools">
      <Link className="plouf-soft" href="/jeux/plouf">
        Quitter la partie
      </Link>
      <button
        type="button"
        className="plouf-soft"
        onClick={() => {
          wake();
          mute(!off);
          setOff(!off);
          try {
            localStorage.setItem(QUIET, off ? "0" : "1");
          } catch {} // private browsing: for this time only
        }}
      >
        {off ? "Remettre le son" : "Couper le son"}
      </button>
    </div>
  );
}
function Result({ id, room, me }: { id: string; room: Room; me: string | null }) {
  const [pending, start] = useTransition();
  const [alone, setAlone] = useState(false);
  const won = room.winner === null ? null : room.playing[room.winner];
  const mine = !!won && won.member === me;
  const watched = !room.playing.some((s) => s.member === me);
  return (
    <section className="plouf-result" role="status">
      <h2>{!won ? "Tout le monde est trempé !" : mine ? "Tu restes au sec !" : `${won.name.split(" ")[0]} reste au sec`}</h2>
      <p>{alone ? "Il faut être au moins deux : invite quelqu’un, ou ajoute des joueurs du club dans les réglages." : !won ? "Personne n’emporte cette manche." : mine ? "Bravo, la manche est à toi." : watched ? "À toi de jouer maintenant." : "La prochaine est pour toi."}</p>
      <div className="plouf-row">
        <button type="button" className="plouf-go" disabled={pending} onClick={() => (wake(), start(async () => setAlone((await launchAction(id)) === "alone")))}>
          Rejouer une manche
        </button>
        <button type="button" className="plouf-soft" disabled={pending} onClick={() => start(async () => void (await settleAction(id)))}>
          Changer les réglages
        </button>
      </div>
    </section>
  );
}

// ───────── Before the round ─────────

function useFaces(seats: Seat[]) {
  const [faces, setFaces] = useState<Record<string, string>>({});
  const looks = JSON.stringify(seats.map((s) => [s.member ?? s.name, s.look]));
  useEffect(() => {
    let gone = false;
    void import("@/modules/village/engine/portraits")
      .then(({ portrait, closeStudio }) => {
        if (gone) return;
        const all = (JSON.parse(looks) as [string, Seat["look"]][]).map(([k, look]) => [k, portrait(look, { head: true, size: 160 })]);
        closeStudio();
        setFaces(Object.fromEntries(all) as Record<string, string>);
      })
      .catch(() => undefined); // without a face, the name is enough
    return () => {
      gone = true;
    };
  }, [looks]);
  return faces;
}
function Lobby({ id, room, me, members }: { id: string; room: Room; me: string | null; members: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const faces = useFaces(room.seats);
  const people = room.seats.filter((s) => s.member).length;
  const arrange = (what: Parameters<typeof arrangeAction>[1]) => start(async () => void (await arrangeAction(id, what)));
  const pick = <V,>(name: string, now: V, choices: [V, string][], f: (v: V) => void) => (
    <fieldset>
      <legend>{name}</legend>
      <div className="plouf-pick">
        {choices.map(([v, text]) => (
          <button key={text} type="button" aria-pressed={now === v} onClick={() => f(v)}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <section className="plouf-lobby plouf-card" aria-label="Avant la manche">
      <h1>Plouf !</h1>
      <p>Pose tes ballons, arrose les autres et reste au sec : la dernière personne sèche gagne.</p>
      <ul className="plouf-seats" aria-label="Qui joue">
        {room.seats.map((s, i) => (
          <li key={s.member ?? s.name} style={{ "--c": TEAM[i] } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn here, on the page */}
            {faces[s.member ?? s.name] ? <img src={faces[s.member ?? s.name]} alt="" /> : <i aria-hidden="true" />}
            <b>{s.member === me ? "Toi" : s.name.split(" ")[0]}</b>
            <span>{s.crowns ? "★".repeat(Math.min(5, s.crowns)) : s.member ? "" : "du club"}</span>
          </li>
        ))}
      </ul>
      <Invite id={id} members={members.filter((m) => !room.seats.some((s) => s.member === m.id))} />
      {pick<Terrain>("Le terrain", room.terrain, [["jardin", "Le jardin"], ["neige", "La neige"]], (terrain) => arrange({ terrain }))}
      {pick("Joueurs en plus, joués par le club", Math.min(room.bots, SEATS - people), Array.from({ length: Math.min(5, SEATS - people) + 1 }, (_, i): [number, string] => [i, String(i)]), (bots) => arrange({ bots }))}
      {room.bots > 0 && people < SEATS && pick("Leur jeu", room.sharp, [[false, "Tranquille"], [true, "Coriace"]], (sharp) => arrange({ sharp }))}
      {message && <p role="alert">{message}</p>}
      <div className="plouf-row plouf-foot">
        <button
          type="button"
          className="plouf-go"
          disabled={pending}
          onClick={() => {
            wake();
            start(async () => setMessage((await launchAction(id)) === "alone" ? "Il faut être au moins deux : invite quelqu’un, ou ajoute un joueur du club." : ""));
          }}
        >
          Lancer la manche
        </button>
        <Rules className="plouf-soft" />
      </div>
    </section>
  );
}
function Invite({ id, members }: { id: string; members: { id: string; name: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  if (!members.length) return null;
  return (
    <>
      <button type="button" className="plouf-soft" onClick={() => (setMessage(""), dialog.current?.showModal())}>
        Inviter des membres
      </button>
      {message && <p role="status">{message}</p>}
      <dialog ref={dialog} className="plouf-dialog" aria-label="Inviter des membres">
        <h2>Qui vient jouer ?</h2>
        <p>Chaque personne invitée reçoit une notification, et joue sur son téléphone.</p>
        <div className="plouf-pick plouf-people">
          {members.map((m) => (
            <button key={m.id} type="button" aria-pressed={picked.includes(m.id)} onClick={() => setPicked((p) => (p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id]))}>
              {m.name}
            </button>
          ))}
        </div>
        <div className="plouf-row plouf-foot">
          <button
            type="button"
            className="plouf-go"
            disabled={pending || !picked.length}
            onClick={() =>
              start(async () => {
                const { message: said } = await inviteAction(id, picked);
                setMessage(said);
                setPicked([]);
                dialog.current?.close();
              })
            }
          >
            Envoyer l’invitation
          </button>
          <button type="button" className="plouf-soft" onClick={() => dialog.current?.close()}>
            N’inviter personne
          </button>
        </div>
      </dialog>
    </>
  );
}

// ───────── The hands ─────────

const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
function useKeys(game: React.RefObject<Playing | null>, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const down = new Set<string>();
    const steer = () => {
      let [x, y] = [0, 0];
      for (const k of down) [x, y] = [x + WAYS[k]![0], y + WAYS[k]![1]];
      game.current?.steer(Math.sign(x), Math.sign(y));
    };
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Space") {
        e.preventDefault();
        wake();
        if (!e.repeat) game.current?.press();
      } else if (WAYS[e.code]) {
        e.preventDefault();
        down.add(e.code);
        steer();
      }
    };
    const release = (e: KeyboardEvent) => down.delete(e.code) && steer();
    const forget = () => {
      down.clear();
      steer();
    };
    addEventListener("keydown", press);
    addEventListener("keyup", release);
    addEventListener("blur", forget);
    const playing = game.current;
    return () => {
      removeEventListener("keydown", press);
      removeEventListener("keyup", release);
      removeEventListener("blur", forget);
      playing?.steer(0, 0);
    };
  }, [game, on]);
}
/** The left thumb: anywhere at the bottom left. */
function Pad({ game }: { game: React.RefObject<Playing | null> }) {
  const stick = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLElement>(null);
  const held = useRef<number | null>(null);
  const lead = (e: React.PointerEvent) => {
    const b = stick.current!.getBoundingClientRect();
    const [x, y] = [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2];
    const d = Math.hypot(x, y) || 1;
    const k = Math.min(1, d / 46) / d;
    game.current?.steer(x * k, y * k);
    knob.current!.style.transform = `translate(${x * k * 40}px,${y * k * 40}px)`;
  };
  const drop = (e: React.PointerEvent) => {
    if (held.current !== e.pointerId) return;
    held.current = null;
    game.current?.steer(0, 0);
    knob.current!.style.transform = "";
  };
  return (
    <div
      className="plouf-pad"
      onPointerDown={(e) => {
        if (held.current !== null) return;
        held.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        wake();
        lead(e);
      }}
      onPointerMove={(e) => held.current === e.pointerId && lead(e)}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      <div ref={stick} className="plouf-stick" aria-hidden="true">
        <i ref={knob} />
      </div>
    </div>
  );
}
