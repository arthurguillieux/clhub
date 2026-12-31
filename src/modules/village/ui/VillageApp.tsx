"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { householdLabel } from "../domain/homes";
import { Button, LinkButton } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import type { Near } from "../engine/village";
import { awaitAnswer, beatNow, beThere, hearFrom, usePresence } from "@/core/presence/store";
import { discoverVillageAction, keepSouvenirAction, raiseHouseAction, snowmanAction, waterAction, waveAction } from "../actions";
import { miniOf } from "@/core/storage/coverMini";
import type { Opened, Preview, Scene, VillageData, VillageHome, VillageWorld } from "../types";
import { isRoom, ROOMS } from "../domain/rooms";
import { AlbumBody, FoundCard } from "./Album";
import { BoardBody } from "./Board";
import { ChestBody } from "./Chest";
import { BedBody, GoatBody, MeadowBody, PotBody, tendBed } from "./Commons";
import { Decorate } from "./Decorate";
import { BedtimeChoice } from "./Bedtime";
import { HouseholdBody } from "./Household";
import { LookEditor } from "./LookEditor";
import { inWoods, raise, RaiseBody, RaisedBody, WoodBody } from "./Plot";
import { UNSENT, waved } from "./waved";
import { GnomesBody } from "./Gnomes";
import { PreviewBody } from "./Preview";
import { clubNow, setClock } from "./clock";
import { Night } from "./Night";
import { throwMine, useAwake, useConfetti, useTonight } from "./useNight";
import { newYearNear } from "../domain/midnight";
import { CORNERS, FURNITURE_PLACES, type Corner } from "./places";
import { VillageStage } from "./Stage";
import { loadEngine, patchVillage, reloadVillage, useVillageData, useVillageFailed, useVillageWorld } from "./store";
import { Titles } from "./Titles";
import { TrophyArt } from "./TrophyArt";
import { FounderBody } from "./Founder";
import { InventoryBody } from "./Inventory";
import { WingBody, WorksBody } from "./Wing";
import { PictureBody, useCorridor } from "./Corridor";
import { GrimoireBody } from "./Hers";
import type { Corridor } from "../data/corridor";
import type { Light } from "../data/lights";
import type { Banner } from "../data/circle";
import { CircleBody, useBanners } from "./Circle";
import { LayLightBody, LightBody, LightsBody, useLights } from "./Lights";
import { HallBody, HangBody, useMuseum, WorkBody } from "./Museum";
import { iAm, onTold } from "@/core/presence/link";
import type { Spot } from "../domain/spot";
import { paintsMe } from "./myFace";
import { Strike } from "./Strike";
import { SayBody, useVoices, type Voices } from "./Say";
import { AURA } from "../domain/east";
import { freeLots } from "../domain/lots";
import { SITES } from "../domain/sites";
import { PLATES } from "../domain/south";
import { OUTSIDE } from "../domain/square";
import type { Bottles } from "../data/bottles";
import { BottleBody, BottlesBody, useBottles } from "./Bottles";
import { Talk, type Words } from "./Talk";
import { board } from "./TrainCall";
import { hearOrgan, muteOrgan, standAt, usePlaying } from "./organStore";
import { TrainRide } from "./TrainRide";
import { hushTrain, iRide, useTrain } from "./trainStore";
import { SWORD } from "../domain/woods";
import { AGORA_BOARD } from "../domain/catalog";
import { ClubBoard } from "./ClubBoard";
import { addPiece } from "../domain/edit";
import { roomsOf, type Work } from "../domain/museum";
import { useDecorating } from "./useDecorating";

/** What each opening between the shelves of the library looks out on. */
const VIEWS = ["L'Agora, un soir de neige", "La place, et le grand tableau", "Le parc, les vélos et le bar à jeux", "La porte de l'Agora"];

/** Only for whoever climbs. */
const Tower = dynamic(() => import("./Tower").then((m) => m.Tower), { ssr: false });
/** Only for whoever sits down at it. */
const Organ = dynamic(() => import("./Organ").then((m) => m.Organ), { ssr: false });
const TowerGate = dynamic(() => import("./TowerGate").then((m) => m.TowerGate), { ssr: false });

type Engine = Awaited<ReturnType<typeof loadEngine>>;
type Portraits = typeof import("../engine/portraits");
type Panel = Opened | { kind: "look"; child: string | null } | { kind: "online" } | { kind: "say"; to?: string } | { kind: "custom" } | { kind: "household" } | { kind: "wood" } | { kind: "bag" } | { kind: "album" } | { kind: "raised" } | null;

/** Where I am, as long as this page of the browser lives: fresher than what came with the village when one goes back to it. */
let lastHere: Spot | null = null;

/** An admin tries it: so long before midnight, in ms. */
const TRIAL_MS = 40_000;

/** The village, full screen. `night`: come for New Year's Eve; `tv`: on the living room's television, `qr` being the way in for the phones. `start`: straight into a home, to its cork board, to the avatar or to my chest. `trying`: an admin wants to see this surprise (engine › surprise). */
export function VillageApp({ start, back: left = null, discovered, trying = null, night = null }: { /** Where I was the last time I left. */ back?: Spot | null; night?: { tv: boolean; qr?: string } | null; start: { home: string | null; look: boolean; chest: boolean; note: boolean; plot?: boolean; work?: string | null; veil?: boolean; bottles?: boolean }; discovered: boolean; trying?: string | null }) {
  const world = useVillageWorld();
  const data = useVillageData();
  // On its way while the village's own data are: neither waits for the other.
  useEffect(() => void loadEngine().catch(() => {}), []);
  const failed = useVillageFailed();
  const engine = useRef<Engine | null>(null);
  const router = useRouter();
  const [flat, setFlat] = useState(false);
  const [back] = useState(() => (start.home || start.look || start.chest || start.note || start.plot || start.work || start.veil || start.bottles || trying || night || !discovered ? null : typeof window === "undefined" ? left : (lastHere ?? left)));
  const [shown, setShown] = useState(false);
  /** On my bicycle: the admins only, for now. */
  const [riding, setRiding] = useState(false);
  /** I am at the organ of the library; someone else is. */
  const [organ, setOrgan] = useState(false);
  const playing = usePlaying();
  /** On a computer: the mouse can lead the view; whether it does. */
  const [mouse, setMouse] = useState(false);
  const [looks, setLooks] = useState(false);
  const mouseLook = (yes: boolean) => {
    setLooks(yes);
    if (yes && !localStorage.getItem(LOOKED)) {
      localStorage.setItem(LOOKED, "1");
      toast("Regarde avec la souris, avance avec Z Q S D, agis d'un clic ou avec E. Échap te rend la souris.");
    }
  };
  const [near, setNear] = useState<Near>(null);
  const [talk, setTalk] = useState<Words | null>(null);
  const [scene, setScene] = useState<{ t: Scene; home: string | null; part: string | null }>({ t: "village", home: null, part: null });
  const [panel, setPanel] = useState<Panel>(null);
  const [revealing, setRevealing] = useState(!discovered && !night);
  const [portraits, setPortraits] = useState<Portraits | null>(null);
  const side = useRef<HTMLElement>(null);
  const close = useCallback(() => setPanel(null), []);
  /** The village was touched beside the panel: it closes, unless something is being made in it (`data-keep`: an avatar, a chest just opened) or written. */
  const leave = () => {
    const writing = [...(side.current?.querySelectorAll("textarea") ?? [])].some((t) => t.value.trim());
    if (!writing && !side.current?.querySelector("[data-keep]")) setPanel(null);
  };

  const mine = data?.homes.find((h) => h.members.includes(data.me)) ?? null;
  const decor = useDecorating(engine, mine);
  const editing = !!decor.where;

  // The others see me where I am: at home, decorating it, or in the Agora; not strolling in the streets meanwhile.
  const train = useTrain();
  const aboard = !!train?.mine;
  const spot = aboard ? "/village/train" : editing ? "/village/deco" : scene.t === "home" && scene.home === mine?.id ? "/village/maison" : scene.t === "bois" || scene.t === "sud" || scene.t === "agora" ? `/village/${scene.t}` : scene.part ? `/village/${scene.part}` : null;
  useEffect(() => {
    beThere(spot);
    if (!spot) void beatNow();
  }, [spot]);
  useEffect(() => () => beThere(null), []);

  // No house of mine yet: whoever wants one chooses its plot. Shown once, the first time; then a button waits, and says nothing.
  const bare = !!mine && !mine.up;
  const [casting, setCasting] = useState(false);
  const asked = useRef(false);
  const calm = shown && !revealing && !night && !trying;
  useEffect(() => {
    if (!calm || !bare || asked.current || (discovered && !start.plot)) return;
    asked.current = true;
    setPanel({ kind: "raise" });
  }, [calm, bare, discovered, start.plot]);
  const free_ = mine && data ? freeLots([data.park, data.play, ...inWoods(data.homes), ...data.homes.flatMap((h) => (h.up && h.plot !== null ? [h.plot] : []))]) : [];
  // They shine as long as I am choosing.
  const offered = panel?.kind === "raise" && !casting ? free_.join() : "";
  useEffect(() => {
    if (shown && !casting) engine.current?.offer(offered ? offered.split(",").map(Number) : []);
  }, [shown, casting, offered]);
  const picked = panel?.kind === "raise" ? panel.plot : undefined;
  useEffect(() => {
    if (picked !== undefined) engine.current?.showPlot(picked);
  }, [picked]);
  const askPlot = () => {
    if (scene.t !== "village") engine.current?.goTo("village"); // changing place closes what was open: the panel comes after
    setPanel({ kind: "raise" });
  };
  // Someone I live with did it already: I have come too, that's all.
  const late = calm && !!mine?.up && !data?.people.find((p) => p.id === data.me)?.came;
  useEffect(() => {
    if (late) raiseHouseAction().catch(() => {});
  }, [late]);
  const summon = async (plot?: number) => {
    if (!mine || !data || casting) return;
    setPanel(null);
    setCasting(true);
    const done = await raise(plot, engine.current, !bare);
    setCasting(false);
    setPanel(!done ? { kind: "raise" } : bare ? { kind: "raised" } : null);
    if (done && !bare) toast("Ta maison est installée sur son nouveau terrain");
  };

  // The museum: its pictures come when one is in the Agora, or straight in front of one of them.
  const { works, reload: reloadMuseum } = useMuseum(scene.t === "agora" || scene.t === "musee" || !!start.work);
  const { lights, reload: reloadLights } = useLights(scene.t === "musee");
  useEffect(() => {
    if (lights) engine.current?.lights(lights);
  }, [lights]);
  const { banners, reload: reloadBanners } = useBanners(scene.t === "musee");
  useEffect(() => {
    if (banners) engine.current?.banners(banners);
  }, [banners]);
  const { bottles, reload: reloadBottles, fish } = useBottles(scene.t === "village" || !!start.bottles, engine);
  /** The one at the end of my line goes back to the water once its words are put away. */
  const reading = panel?.kind === "bottle";
  const wasReading = useRef(false);
  useEffect(() => {
    if (wasReading.current && !reading) engine.current?.giveBack();
    wasReading.current = reading;
  }, [reading]);
  const { corridor, reload: reloadCorridor } = useCorridor(scene.t === "musee" || !!start.veil);
  const towards = useRef(!!start.veil);
  useEffect(() => {
    const e = engine.current;
    if (!shown || !corridor || !e) return;
    e.corridor(corridor.portraits.map((p) => p.id), corridor.unveiled);
    if (!towards.current) return;
    towards.current = false;
    e.toCorridor(); // changing place closes what was open: the panel comes after
    setPanel({ kind: "picture", picture: "voile-1" });
  }, [corridor, shown]);
  /** The frame to stand in front of as soon as it hangs there. */
  const wanted = useRef(start.work ?? null);
  useEffect(() => {
    const e = engine.current;
    if (!shown || !works || !e) return;
    const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    e.exhibit(roomsOf(works, today));
    const work = wanted.current;
    if (!work) return;
    wanted.current = null;
    if (e.showWork(work)) setPanel({ kind: "work", work }); // changing place closes what was open: the panel comes after
    else toast("Ce cadre n'est plus accroché.");
  }, [works, shown]);
  // Said once, until it is done.
  const [untold, setUntold] = useState(false);
  const openWorkshop = () => {
    if (!portraits) import("../engine/portraits").then(setPortraits, () => toast("L'atelier n'a pas pu s'ouvrir. Réessaie."));
  };
  const openLook = (child: string | null) => {
    setPanel({ kind: "look", child });
    openWorkshop();
  };
  const openOnline = () => {
    setPanel({ kind: "online" });
    openWorkshop();
  };
  /** With me. */
  const online = 1 + (world?.people.filter((p) => p.online && p.id !== world.me).length ?? 0);
  const openCustom = () => {
    setPanel({ kind: "custom" });
    openWorkshop();
  };
  const openChest = (e = engine.current) => {
    e?.showChest(); // changing place closes what was open: the panel comes after
    setPanel({ kind: "chest" });
    openWorkshop();
  };
  const room = scene.t === "salle" && isRoom(scene.part) ? scene.part : null;
  // On the table of the tea room, the covers of the last recos.
  useEffect(() => {
    if (room !== "the") return;
    const stop = new AbortController();
    fetch("/api/village/apercu?quoi=media", { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: Preview | null) => engine.current?.display((p?.groups[0]?.items ?? []).flatMap((i) => (i.image ? [miniOf(i.image) ?? i.image] : []))))
      .catch(() => {});
    return () => stop.abort();
  }, [room]);
  // Something for my album. It is kept at once, and shows itself for a while.
  const [found, setFound] = useState<string | null>(null);
  useEffect(() => {
    if (!found) return;
    const timer = setTimeout(() => setFound(null), 8000);
    return () => clearTimeout(timer);
  }, [found]);
  const keep = (k: string) => {
    openWorkshop();
    if (k === SWORD) setTimeout(() => toast("L'épée est à toi. Son socle aussi : il t'attend dans Personnaliser, chez toi."), 4200);
    else setFound(k);
    // Seen because an admin asked for it: it stays to be found.
    if (trying) return;
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    patchVillage((d) => (d.souvenirs.some((s) => s.k === k) ? d : { ...d, souvenirs: [...d.souvenirs, { k, day }] }));
    keepSouvenirAction(k).catch(() => toast("Ce souvenir n'a pas pu être gardé. Il t'attendra au même endroit."));
  };
  const openBag = () => {
    setPanel({ kind: "bag" });
    openWorkshop();
  };
  const openAlbum = () => {
    setFound(null);
    setPanel({ kind: "album" });
    openWorkshop();
  };
  const build = (step: number) =>
    snowmanAction(step).then(
      (snowman) => patchVillage((d) => ({ ...d, snowman })),
      () => toast("La neige n'a pas tenu. Réessaie."),
    );
  // Drawn standing up again at once; nothing is lost if it couldn't be kept, it will ask again.
  const water = (home: string, plant: string) => {
    patchVillage((d) => ({ ...d, thirsty: { ...d.thirsty, [home]: (d.thirsty[home] ?? []).filter((p) => p !== plant) } }));
    waterAction(home, plant).catch(() => {});
  };
  const decorate = (where: "in" | "out") => {
    setPanel(null);
    openWorkshop();
    decor.start(where);
  };
  const plant = ({ name, code }: { name: string; code: string }) => {
    decorate("out");
    // By the gate, where one sees it on arriving.
    const [x, y] = decor.gate;
    if (decor.apply((h) => addPiece(h, "out", "nain", [x, y - 2], decor.gate, -1, 1, { n: code }), "Il n'y a plus de place dans ton jardin : range quelque chose d'abord.")) toast(`${name} est près de ton portail. Glisse-le où tu veux.`);
  };
  // The second, tiny renderer goes with the page.
  useEffect(() => () => portraits?.closeStudio(), [portraits]);

  // New Year's Eve. Who comes for it is there at once; who was already in the village is invited.
  const tonight = useTonight();
  const tv = !!night?.tv;
  const [party, setParty] = useState<{ zero: number; year: number } | null>(null);
  const [sound, setSound] = useState(tv);
  const join = async (e = engine.current) => {
    const now = clubNow();
    const { at, year } = newYearNear(now);
    const p = { zero: trying === "reveillon" ? now + TRIAL_MS : at, year };
    if (!trying) await setClock(3);
    e?.party({ left: p.zero - clubNow(), year, tv, sound: tv || sound });
    setPanel(null);
    setParty(p);
  };
  // It's over: the Agora is itself again. A television left on keeps dancing.
  const over = !!party && !trying && !tv && !tonight;
  const partying = party && !over ? party : null;
  useEffect(() => {
    if (over) engine.current?.party(null);
  }, [over]);
  useAwake(!!partying);
  useConfetti(!!partying && !trying, tv ? 1200 : 4000, (by) => by !== data?.me && engine.current?.confetti(by));

  const nameOf = (id: string) => data?.people.find((p) => p.id === id)?.name ?? "un membre";
  const drawn = async (id?: string, options: { size: number; head?: boolean } = { size: 220 }): Promise<string | null> => {
    const p = data?.people.find((q) => q.id === id);
    return p ? import("../engine/portraits").then((m) => m.portrait(p.look, options)).catch(() => null) : null;
  };
  const drawMe = useEffectEvent(() => drawn(data?.me, { head: true, size: 96 }));
  useEffect(() => paintsMe(() => drawMe()), []);
  // What is written over the heads: only what people really wrote. On the television, what is meant for all.
  const [voices, speak] = useVoices(shown && !trying, data?.me, tv);
  const heard = useRef(new Set<string>());
  const hear = useEffectEvent(() => {
    const all: Record<string, string> = {},
      asides: Record<string, string> = {};
    for (const [by, v] of Object.entries(voices)) {
      all[by] = v.text;
      if (v.to) asides[by] = by === data?.me ? `Pour ${nameOf(v.to)} seulement` : "Pour toi seulement";
    }
    engine.current?.voices(all, asides);
    // Said to me from elsewhere: it comes to me.
    for (const [by, v] of Object.entries(voices)) {
      const id = `say-${by}-${v.at}`;
      if (!v.to || v.told || by === data?.me || heard.current.has(id)) continue;
      heard.current.add(id);
      if (!engine.current?.sees(by)) void drawn(by).then((portrait) => hearFrom({ id, from: by, name: nameOf(by), image: null, portrait, reply: true, text: v.text }));
    }
  });
  useEffect(() => {
    if (shown) hear();
  }, [voices, shown]);
  useEffect(() => () => engine.current?.voices({}), []);
  // Where the others really are, as they walk; and I leave when this page does.
  useEffect(() => {
    if (!shown || trying) return;
    const all = (spots: Record<string, Spot>) => engine.current?.spots(spots, true);
    const stops = [
      onTold<{ spots: Record<string, Spot> }>("hello", (h) => all(h.spots)),
      onTold("spots", all),
      onTold<{ id: string; spot: Spot | null }>("spot", ({ id, spot }) => engine.current?.spots({ [id]: spot })),
    ];
    return () => stops.forEach((stop) => stop());
  }, [shown, trying]);
  useEffect(() => {
    const left = () => iAm(null);
    addEventListener("pagehide", left);
    return () => {
      removeEventListener("pagehide", left);
      left();
      engine.current?.spots({}, true);
    };
  }, []);

  // The little train: my villager follows my seat, whether I got on from here or from another page.
  const id = data?.me;
  useEffect(() => {
    if (id) iRide(id);
  }, [id]);
  useEffect(() => {
    if (shown && !trying) engine.current?.train(train);
  }, [train, shown, trying]);
  const quiet = !shown || revealing || editing || casting || tv || !!trying || scene.t === "tour";
  useEffect(() => {
    hushTrain(quiet);
    return () => hushTrain(false);
  }, [quiet]);

  // The organ of the library, heard from wherever I am; not over the party, nor on the television.
  const deaf = !!partying || tv || !!trying;
  useEffect(() => {
    if (shown && !trying) return hearOrgan((n, yes) => engine.current?.pipe(n, yes));
  }, [shown, trying]);
  useEffect(() => standAt(lastHere, deaf), [deaf, scene]);

  // The panel pushes the picture aside instead of hiding what it is about.
  useEffect(() => {
    const el = side.current;
    // What decorates is at the bottom on any screen.
    const wide = !editing && matchMedia("(min-width: 768px)").matches;
    engine.current?.setInset(el && wide ? el.offsetWidth : 0, el && !wide ? el.offsetHeight : 0);
  }, [panel, portraits, editing]);
  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [panel, close]);

  // « M » as in message: what I say is written straight away.
  const free = shown && !revealing && !panel && !editing && !casting && !tv && !organ && scene.t !== "tour";
  useEffect(() => {
    if (!free) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "m" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
      e.preventDefault(); // or the letter would be the first of the line
      setPanel({ kind: "say" });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [free]);

  // Someone says hello while I'm here: their villager does too.
  const [hello] = usePresence().waves;
  const helloFrom = hello?.from;
  const helloId = hello?.id;
  useEffect(() => {
    if (helloFrom && helloId && shown) engine.current?.wavedBy(helloFrom);
  }, [helloFrom, helloId, shown]);
  const wave = (who: string) => {
    setPanel(null);
    const name = nameOf(who);
    engine.current?.waveAt(who);
    // My villager comes along, to say it themselves on the other's screen.
    drawn(data?.me).then((portrait) => waveAction(who, false, portrait)).then(
      (r) => {
        if (r === "now") awaitAnswer();
        toast(waved(r, name));
      },
      () => toast(UNSENT),
    );
  };

  // In the tower: who I am there, drawn once.
  const climbing = scene.t === "tour";
  const [myFace, setMyFace] = useState<string | null>(null);
  const showMe = useEffectEvent(() => drawn(data?.me, { head: true, size: 96 }));
  useEffect(() => {
    if (climbing) void showMe().then(setMyFace);
  }, [climbing]);
  const foe = useRef<((id: string | number) => void) | null>(null);
  const hearFoe = useCallback((hear: ((id: string | number) => void) | null) => void (foe.current = hear), []);

  /** On foot, by the doors. */
  const go = (t: Scene, home: string | null = null, enters = true) => {
    setPanel(null);
    engine.current?.setInset(0, 0);
    engine.current?.walkTo(t, home, enters);
  };
  const here = scene.home ? data?.homes.find((h) => h.id === scene.home) : null;
  const title = scene.t === "agora" ? "L'Agora" : scene.t === "musee" ? "Le musée" : scene.t === "train" ? "Le petit train" : scene.t === "bois" ? "Les Bois perdus" : scene.t === "sud" ? "La route du sud" : scene.t === "livres" ? "La bibliothèque" : scene.t === "est" ? "La forêt de l'est" : climbing ? "La tour" : room ? ROOMS[room].n : here ? (here === mine ? "Chez toi" : `Chez ${householdLabel(here.members.map(nameOf))}`) : "Le village";
  const lost = flat || (failed && !data);

  return (
    <main className={`vg-page fixed inset-0 z-50 overflow-hidden bg-ground text-ink ${revealing ? "vg-revealing" : ""} ${tv ? "vg-tv" : ""}`}>
      <h1 className="sr-only">Le village du CLHUB</h1>
      {!lost && (
        <VillageStage
          world={world}
          scene={start.home ? "home" : night ? "agora" : "village"}
          homeId={start.home}
          back={back}
          reveal={revealing}
          className="absolute! inset-0"
          onShown={(e) => {
            engine.current = e;
            setShown(true);
            setMouse(matchMedia("(hover: hover) and (pointer: fine)").matches);
            setUntold(matchMedia("(pointer: coarse)").matches && !localStorage.getItem(LED));
            // The television waits for a click: without one, a browser keeps silent.
            if (night) {
              if (!tv && (tonight || trying)) void join(e);
              return;
            }
            if (trying) {
              if (trying === "danse") e.goTo("agora");
              setTimeout(() => e.surprise(trying), 1500);
            }
            if (!discovered) discoverVillageAction().catch(() => {});
            else if (start.look) openLook(null);
            else if (start.chest) openChest(e);
            else if (start.bottles) setPanel({ kind: "bottles" });
            else if (start.note && start.home) setPanel({ kind: "piece", piece: "liege", who: null, home: start.home });
          }}
          onFail={() => {
            setFlat(true);
            setRevealing(false);
          }}
          onNear={setNear}
          onFoe={(id) => foe.current?.(id)}
          onLead={() => {
            if (!untold) return;
            setUntold(false);
            localStorage.setItem(LED, "1");
          }}
          onFind={keep}
          onBuild={build}
          onWater={water}
          onGarden={tendBed}
          onSpot={(spot) => {
            if (trying || tv) return;
            lastHere = spot;
            iAm(spot);
            standAt(spot, deaf);
          }}
          onTalk={setTalk}
          onAway={leave}
          onRide={setRiding}
          onOrgan={setOrgan}
          onMouseLook={mouseLook}
          onBoard={() => void board()}
          onBottle={async () => {
            const bottle = await fish();
            if (bottle) return setPanel({ kind: "bottle", bottle });
            toast("Un remous, et la bouteille est repartie. Ce sera pour la prochaine fois.");
            engine.current?.giveBack();
          }}
          onScene={(s) => {
            setScene(s);
            setPanel(null);
            setOrgan(false);
          }}
          onOpen={(what) => {
            if (what.kind === "chest") return openChest();
            if (what.kind === "link") {
              return router.push(what.href);
            }
            if (what.kind === "person" && what.wave) return wave(what.who);
            if (what.kind === "goat" || what.kind === "meadow" || (what.kind === "corner" && what.corner === "nains")) openWorkshop();
            setPanel(what);
          }}
          {...decor.listeners}
          onLift={(tag) => {
            setPanel(null);
            decor.listeners.onLift(tag);
          }}
        />
      )}
      {!shown && !lost && <p className="absolute inset-0 grid place-items-center bg-[#232a63] font-display text-lg font-extrabold text-white">Le village arrive…</p>}
      {revealing && shown && <Titles onDone={() => setRevealing(false)} />}

      {(!revealing || lost) && (
        <>
          <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            {!editing && !climbing && (
              <Link href="/" className={`${PILL} shrink-0 whitespace-nowrap`}>
                ‹ Quitter<span className="max-sm:sr-only">&nbsp;le village</span>
              </Link>
            )}
            {!lost && !climbing && (
              <div className="vg-hud vg-bubbles">
                {shown && world && !editing && !panel && (
                  <Bubble label={`${online} en ligne : voir qui est où`} hint="Qui est où" onClick={openOnline}>
                    <Here />
                    <b>{online}</b>
                  </Bubble>
                )}
                {free && (
                  <Bubble label="Dire quelque chose" hint="Dire quelque chose (M)" onClick={() => setPanel({ kind: "say" })}>
                    💬
                  </Bubble>
                )}
                {free && riding && (
                  <Bubble label="Rendre le vélo" hint="Descendre du vélo" pressed onClick={() => engine.current?.ride(false)}>
                    🚲
                  </Bubble>
                )}
                {free && mouse && (
                  <Bubble label="Caméra à la souris" hint="Caméra à la souris (C)" pressed={looks} onClick={() => engine.current?.look(!looks)}>
                    🖱️
                  </Bubble>
                )}
                {free && (
                  <Bubble label="Ouvrir l'inventaire" hint="Inventaire" onClick={openBag}>
                    🎒
                  </Bubble>
                )}
                {free && mine && (
                  <Bubble label="Personnaliser" hint="Personnaliser" onClick={openCustom}>
                    🎨
                  </Bubble>
                )}
                {shown && mine && !editing && !panel && !!data?.chests.length && (
                  <button type="button" onClick={() => openChest()} className={CALL}>
                    <span aria-hidden="true">🧰</span>{" "}Un coffre t&apos;attend
                  </button>
                )}
                {shown && bare && !panel && !casting && (
                  <button type="button" onClick={askPlot} className={`${PILL} gap-2`}>
                    <span aria-hidden="true">🏡</span> Demander un terrain
                  </button>
                )}
              </div>
            )}
          </header>
          <div aria-live="polite">{found && !panel && !editing && <FoundCard key={found} k={found} portraits={portraits} onOpen={openAlbum} />}</div>
          {/* Where I am, when the bar below doesn't say it: words, and nothing to touch. */}
          {here && here !== mine && !lost && !editing && (
            <p className="pointer-events-none absolute left-0 top-17 max-w-[62%] px-5 font-display text-xl font-extrabold text-white [text-shadow:0_1px_3px_#14141d,0_2px_12px_rgb(10_10_25/0.9)] md:inset-x-0 md:top-4 md:max-w-none md:text-center">{title}</p>
          )}

          {climbing && shown && data && <Tower engine={engine} name={nameOf(data.me)} face={myFace} onFoe={hearFoe} onLeave={() => engine.current?.comeDown()} />}
          {shown && !lost && !editing && (!climbing || partying || tonight) && (
            <Night
              party={partying}
              tonight={tonight}
              tv={tv}
              qr={night?.qr}
              here={world?.people.filter((p) => p.online && p.id !== world.me).map((p) => p.name) ?? []}
              inAgora={scene.t === "agora"}
              sound={sound}
              onSay={() => setPanel({ kind: "say" })}
              onJoin={() => (partying ? go("agora") : void join())}
              onSound={(yes) => {
                setSound(yes);
                engine.current?.partySound(yes);
              }}
              onThrow={() => {
                if (data) engine.current?.confetti(data.me);
                if (!trying) throwMine();
              }}
            />
          )}
          {lost && data && <FlatVillage data={data} free={free_} onRaise={bare ? summon : null} />}
          {lost && !data && (
            <div className="absolute inset-0 grid place-content-center gap-3 p-6 text-center">
              <p>Le village n&apos;a pas pu se charger.</p>
              <Button onClick={() => void reloadVillage()}>Réessayer</Button>
            </div>
          )}

          {!lost && shown && !climbing && (
            <>
              {!panel && (
                <div className={`vg-hud absolute hidden -translate-y-1/2 flex-col gap-0.5 rounded-full bg-[#0c0c14]/70 p-0.5 text-white md:flex ${editing ? "top-1/3 left-3" : "top-1/2 right-3"}`}>
                  <Round label="Se rapprocher" onClick={() => engine.current?.zoom(0.8)}>+</Round>
                  <Round label="S'éloigner" onClick={() => engine.current?.zoom(1.25)}>−</Round>
                  <Round label={editing ? "Tourner la vue" : "Tourner"} onClick={() => engine.current?.turnView(Math.PI / 4)}>↻</Round>
                </div>
              )}
              {!panel && !editing && !casting && !organ && (
                <div className="vg-hud pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  {untold && !talk && <p className="rounded-full bg-[#0c0c14]/85 px-4 py-2 text-sm font-semibold text-white">Glisse ton doigt pour te promener</p>}
                  {playing?.audible && !partying && (
                    <p className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 rounded-3xl bg-[#0c0c14]/80 pl-4 text-sm font-semibold text-white">
                      <span aria-live="polite">{playing.by ? `${nameOf(playing.by)} joue de l'orgue` : "Quelqu'un joue de l'orgue"}</span>
                      <button type="button" className="min-h-11 rounded-full px-4 underline underline-offset-4 hover:bg-white/15" onClick={() => muteOrgan(!playing.muted)}>
                        {playing.muted ? "Remettre le son" : "Couper le son"}
                      </button>
                    </p>
                  )}
                  {near && (
                    <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
                      {near.map((c) =>
                        c.t === "coup" ? (
                          <Strike key={c.t} name={c.n} engine={engine} />
                        ) : (
                          <Button key={c.t} className="min-h-12 px-6 text-base shadow-xl" onClick={() => engine.current?.act(c.t)}>
                            {c.n}
                          </Button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {organ && shown && !lost && <Organ aloud={!trying} onLeave={() => engine.current?.act("debout")} />}
          {train?.mine && shown && !lost && !panel && <TrainRide key={train.seed} ride={train} onSound={(yes) => engine.current?.trainSound(yes)} onReturn={() => data && !data.souvenirs.some((s) => s.k === "billet") && keep("billet")} />}
          {talk && !panel && !editing && !lost && !train?.mine && <Talk words={talk} onAnswer={(c) => engine.current?.answer(c)} />}
          {editing && mine && !lost && <Decorate festivity={data?.festivity ?? null} granted={data?.granted ?? []} decor={decor} engine={engine} mine={mine} portraits={portraits} tray={side} />}
          {panel && !editing && !lost && data && world && (
            <aside
              ref={side}
              aria-label="Panneau du village"
              data-look={looksLike(panel)}
              className={`vg-panel absolute inset-x-0 bottom-0 flex flex-col rounded-t-3xl border border-line bg-surface text-ink shadow-2xl md:inset-x-auto md:top-3 md:right-3 md:bottom-auto md:rounded-card md:w-[25rem] ${panel.kind === "look" ? "h-[68dvh] md:h-[calc(100%-1.5rem)]" : "max-h-[62dvh] md:max-h-[calc(100%-1.5rem)]"}`}
            >
              <button type="button" onClick={close} aria-label="Fermer le panneau" className="absolute top-2 right-2 z-10 grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">
                ✕
              </button>
              {panel.kind === "chest" && mine ? (
                <ChestBody data={data} mine={mine} portraits={portraits} engine={engine} decor={decor} onDecorate={decorate} onClose={close} />
              ) : (
              <PanelBody
                panel={panel}
                data={data}
                world={world}
                inside={scene.home}
                works={works}
                lights={lights}
                onLights={reloadLights}
                banners={banners}
                onBanners={reloadBanners}
                bottles={bottles}
                onBottles={reloadBottles}
                corridor={corridor}
                onCorridor={reloadCorridor}
                onLight={(light) => setPanel({ kind: "light", light })}
                engine={engine}
                free={free_}
                onPick={(plot) => setPanel({ kind: "raise", plot })}
                onRaise={summon}
                onMuseum={reloadMuseum}
                onGoat={(goat) => setPanel(goat ? { kind: "goat", goat } : { kind: "meadow" })}
                onGnome={plant}
                onHang={(place) => setPanel({ kind: "hang", place })}
                onHung={(work) => {
                  wanted.current = work;
                  return reloadMuseum();
                }}
                portraits={portraits}
                onEnter={(id) => go("home", id, id === mine?.id)}
                onSee={(corner) => go(corner && !OUTSIDE.includes(corner) ? "agora" : "village")}
                onLook={openLook}
                onWave={wave}
                onTalk={(who) => setPanel({ kind: "say", to: who })}
                onDecorate={decorate}
                onCustom={openCustom}
                onBag={openBag}
                onAlbum={openAlbum}
                onMove={askPlot}
                onWood={() => setPanel({ kind: "wood" })}
                onHousehold={() => setPanel({ kind: "household" })}
                onNotes={(id) => setPanel({ kind: "piece", piece: "liege", who: null, home: id })}
                voice={voices[data.me] ?? null}
                voices={voices}
                onSay={async (text, to = null) => speak(text, to, to && (await drawn(data?.me)))}
                onReplay={() => {
                  setPanel(null);
                  setRevealing(true);
                  engine.current?.setInset(0, 0);
                  engine.current?.reveal();
                }}
                onClose={close}
              />
              )}
            </aside>
          )}
        </>
      )}
    </main>
  );
}

/** This device has already led its villager with a finger. */
const LED = "clhub-village-glisse";
const LOOKED = "clhub-village-souris";

/** What the panel is dressed as. */
const looksLike = (p: NonNullable<Panel>) =>
  p.kind === "goat" ? "meadow" : p.kind === "meadow" || p.kind === "bed" || p.kind === "pot" ? p.kind : p.kind === "tower" || p.kind === "hero" || p.kind === "stone" || p.kind === "aura" ? "tower" : p.kind === "album" || p.kind === "bag" ? p.kind : p.kind === "site" || p.kind === "plate" || p.kind === "wing" || p.kind === "works" ? "plank" : p.kind === "grimoire" || p.kind === "circle" ? "grimoire" : p.kind === "bottles" || p.kind === "bottle" ? "bottle" : p.kind === "lay" || p.kind === "light" || p.kind === "lights" ? "lotus" : p.kind === "work" || p.kind === "hang" || p.kind === "hall" || p.kind === "founder" || p.kind === "picture" ? "museum" : p.kind === "corner" ? (CORNERS[p.corner] ?? FURNITURE_PLACES[p.corner])?.look : p.kind === "piece" ? (p.piece === "liege" ? "cork" : p.piece === "tableau" ? "trophy" : FURNITURE_PLACES[p.piece]?.look) : undefined;

const PILL = "pointer-events-auto inline-flex min-h-11 items-center rounded-full bg-[#0c0c14]/80 px-4 text-sm font-semibold text-white hover:bg-[#0c0c14]";
/** Something that waits for me: it may be seen. */
const CALL = "pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-ink shadow-xl";

/** What can be done anywhere: a small round thing with its sign; its name comes under the mouse. */
function Bubble({ label, hint, pressed, onClick, children }: { label: string; hint: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} data-hint={hint} onClick={onClick} className={`vg-bubble${pressed ? " vg-pressed" : ""}`}>
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

function Round({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-full text-xl font-bold text-white hover:bg-white/15">
      {children}
    </button>
  );
}
interface BodyProps {
  panel: NonNullable<Panel>;
  data: VillageData;
  world: VillageWorld;
  /** The home I am in. */
  inside: string | null;
  portraits: Portraits | null;
  /** The museum: what hangs there, to ask again after a change, to stand in front of what was just hung. */
  works: Work[] | null;
  /** The lights of the Source, to ask again after a change; one of them. */
  lights: Light[] | null;
  onLights: () => Promise<void>;
  /** The challenges of the ring, to ask again after a change. */
  banners: Banner[] | null;
  onBanners: () => Promise<void>;
  bottles: Bottles | null;
  onBottles: () => Promise<void>;
  /** The corridor of the wing of Sekhmet, to ask again after a change. */
  corridor: Corridor | null;
  onCorridor: () => Promise<void>;
  onLight: (id: string) => void;
  /** The plots I may settle on; choosing one; making my house appear there. */
  free: number[];
  onPick: (plot: number) => void;
  onRaise: (plot: number) => Promise<unknown>;
  engine: React.RefObject<Engine | null>;
  onMuseum: () => Promise<void>;
  /** That goat, or all of them. */
  onGoat: (goat: string | null) => void;
  onHang: (place: string) => void;
  /** Puts that gnome in my garden, and takes me there to place it. */
  onGnome: (gnome: { name: string; code: string }) => void;
  onHung: (work: string) => Promise<void>;
  onEnter: (home: string) => void;
  /** Go where their villager is: their corner of the Agora, or the streets. */
  onSee: (corner: string | null) => void;
  onLook: (child: string | null) => void;
  onWave: (who: string) => void;
  onTalk: (who: string) => void;
  /** The line over my head, those over the others', and a new one. */
  voice: Voices[string] | null;
  voices: Voices;
  onSay: (text: string, to?: { id: string; name: string } | null) => Promise<boolean>;
  onNotes: (home: string) => void;
  onDecorate: (where: "in" | "out") => void;
  onCustom: () => void;
  onBag: () => void;
  onAlbum: () => void;
  /** Another plot for my house. */
  onMove: () => void;
  onWood: () => void;
  onHousehold: () => void;
  onReplay: () => void;
  onClose: () => void;
}

function PanelBody({ panel, data, world, inside, portraits, works, lights, onLights, banners, onBanners, bottles, onBottles, corridor, onCorridor, onLight, engine, free, onPick, onRaise, onMove, onWood, onMuseum, onGoat, onGnome, onHang, onHung, onEnter, onSee, onLook, onWave, onTalk, onNotes, onDecorate, onCustom, onBag, onAlbum, onHousehold, voice, voices, onSay, onReplay, onClose }: BodyProps) {
  const person = (id: string) => world.people.find((p) => p.id === id);
  const face = (p: { look: VillageWorld["people"][number]["look"] }, size = "h-12 w-12") => {
    const src = portraits?.portrait(p.look, { head: true, size: 96 });
    // eslint-disable-next-line @next/next/no-img-element -- drawn here
    return src ? <img src={src} alt="" className={`${size} shrink-0 rounded-full bg-[#b9cfe6] object-cover`} /> : <span className={`${size} shrink-0 rounded-full bg-[#b9cfe6]`} />;
  };
  const title = (h: VillageHome) => (h.members.includes(data.me) ? (h.members.length > 1 ? "Chez vous" : "Chez toi") : `Chez ${householdLabel(h.members.map((m) => person(m)?.name ?? "un membre"))}`);

  if (panel.kind === "look") {
    const kid = panel.child ? data.homes.flatMap((h) => h.kids).find((k) => k.id === panel.child) : null;
    const me = data.people.find((p) => p.id === data.me)!;
    const who = kid ? { id: kid.id, name: kid.name, look: kid.look, child: true } : { id: me.id, name: me.name, look: me.look, child: false, totem: data.founders.find((f) => f.id === data.me)?.totem };
    return (
      <>
        <Head>{kid ? `L'avatar : ${kid.name}` : "Ton avatar"}</Head>
        {portraits ? <LookEditor key={who.id} portraits={portraits} who={who} onDone={onClose} /> : <p className="px-5 text-sm text-muted">L&apos;atelier s&apos;ouvre…</p>}
      </>
    );
  }
  if (panel.kind === "raise") return <RaiseBody data={data} free={free} moving={data.homes.some((h) => h.up && h.members.includes(data.me))} plot={panel.plot} onPick={onPick} onRaise={(plot) => void onRaise(plot)} />;
  if (panel.kind === "wood") return <WoodBody data={data} onDone={onClose} />;
  if (panel.kind === "raised") return <RaisedBody onEnter={() => onEnter(data.homes.find((h) => h.members.includes(data.me))!.id)} onLook={() => onLook(null)} />;
  if (panel.kind === "tower" || panel.kind === "hero") return <TowerGate me={data.me} hero={panel.kind === "hero" ? panel.hero : null} onClimb={(run) => void engine.current?.climb(run)} />;
  if (panel.kind === "aura")
    return (
      <div className="tw-gate tw-aura">
        <h2>{AURA.n}</h2>
        <p>{AURA.text}</p>
        {world.east.way !== "shut" && (
          <button type="button" className="tw-go" onClick={() => engine.current?.goTo("est")}>
            Y aller quand même
          </button>
        )}
      </div>
    );
  if (panel.kind === "stone") return <p className="tw-stone">{world.east.plaque}</p>;
  if (panel.kind === "site")
    return (
      <div className="vg-sign">
        <h2>{SITES[panel.site].n}</h2>
        <strong>En construction</strong>
        <p>{SITES[panel.site].text}</p>
      </div>
    );
  if (panel.kind === "between")
    return (
      <figure className="vg-between">
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the village, already small */}
        <img src={`/village/livres/vue${panel.view}.webp`} alt="Le village, vu entre les livres" width={900} height={506} />
        <figcaption>{VIEWS[panel.view]}</figcaption>
      </figure>
    );
  if (panel.kind === "plate")
    return (
      <div className="vg-sign vg-plate">
        <h2>{PLATES[panel.plate].n}</h2>
        <p>{PLATES[panel.plate].text}</p>
      </div>
    );
  if (panel.kind === "meadow" || panel.kind === "goat" || panel.kind === "bed" || panel.kind === "pot") {
    const { commons } = data;
    if (!commons) return null;
    const nameOf = (id: string) => data.people.find((p) => p.id === id)?.name ?? "un ancien membre";
    if (panel.kind === "pot") return <PotBody commons={commons} />;
    if (panel.kind === "bed")
      return (
        <BedBody
          bed={panel.bed}
          commons={commons}
          onDo={(choice) => {
            onClose();
            engine.current?.act(choice);
          }}
          onClose={onClose}
        />
      );
    const shared = { commons, me: data.me, nameOf, portraits };
    return panel.kind === "goat" ? <GoatBody key={panel.goat} {...shared} goat={panel.goat} onMeadow={() => onGoat(null)} /> : <MeadowBody {...shared} onGoat={onGoat} />;
  }
  if (panel.kind === "bag")
    return (
      <>
        <Head>Ton inventaire</Head>
        <InventoryBody souvenirs={data.souvenirs.filter((s) => s.k !== SWORD).length} sword={data.souvenirs.some((s) => s.k === SWORD)} portraits={portraits} onAlbum={onAlbum} viewpoint={() => engine.current?.viewpoint() ?? null} />
      </>
    );
  if (panel.kind === "album")
    return (
      <>
        <button type="button" onClick={onBag} className="absolute top-2 left-3 z-10 min-h-11 rounded-full px-2 text-sm font-semibold text-muted hover:text-ink">
          ‹ L&apos;inventaire
        </button>
        <div className="shrink-0 pt-9">
          <Head>Ton album de souvenirs</Head>
        </div>
        <AlbumBody found={data.souvenirs} portraits={portraits} />
      </>
    );
  if (panel.kind === "person") {
    const p = person(panel.who);
    const home = data.homes.find((h) => h.members.includes(panel.who));
    if (!p) return null;
    return (
      <>
        <Head>{p.name}</Head>
        <div className="flex flex-col items-start gap-3 overflow-y-auto px-5 pb-6">
          <p className="text-sm text-muted">{p.online ? `En ce moment ${p.doing ?? "dans le CLHUB"}.` : "Pas là en ce moment."}</p>
          <Button onClick={() => onWave(p.id)}>
            <span aria-hidden="true">👋</span> Faire coucou
          </Button>
          {p.online && (
            <Button variant="ghost" onClick={() => onTalk(p.id)}>
              <span aria-hidden="true">💬</span> Lui dire quelque chose
            </Button>
          )}
          <p className="text-xs text-muted">Une petite bulle s&apos;affiche sur son écran, sans interrompre ce qui s&apos;y passe.</p>
          <div className="flex flex-wrap gap-2">
            {home?.up && !home.members.includes(data.me) && (
              <Button variant="ghost" onClick={() => onEnter(home.id)}>
                Aller {title(home).replace(/^C/, "c")}
              </Button>
            )}
            <LinkButton variant="ghost" href={`/membres/${p.id}`}>
              Voir sa fiche
            </LinkButton>
          </div>
        </div>
      </>
    );
  }
  if (panel.kind === "corner" && panel.corner === "nains") return <GnomesBody gnomes={data.gnomes} up={data.homes.some((h) => h.up && h.members.includes(data.me))} portraits={portraits} onPlace={onGnome} />;
  if (panel.kind === "corner") {
    const c = CORNERS[panel.corner] ?? FURNITURE_PLACES[panel.corner];
    return c ? <CornerBody corner={c} me={data.me} /> : null;
  }
  if (panel.kind === "piece" && panel.home === AGORA_BOARD)
    return (
      <ClubBoard key={panel.part} at={panel.part} me={data.me} />
    );
  if (panel.kind === "piece" && panel.piece === "liege") {
    const home = data.homes.find((h) => h.id === panel.home);
    return home ? <BoardBody key={home.id} home={home.id} mine={home.members.includes(data.me)} title={`Les petits mots : ${title(home).replace(/^C/, "c")}`} /> : null;
  }
  if (panel.kind === "piece" && panel.piece !== "tableau") {
    const c = FURNITURE_PLACES[panel.piece];
    if (!c) return null;
    const home = data.homes.find((h) => h.id === panel.home);
    if (panel.piece !== "biblio" || !home) return <CornerBody corner={c} me={data.me} home={panel.home} />;
    const theirs = !home.members.includes(data.me);
    const names = home.members.map((id) => ({ id, name: person(id)?.name ?? "un membre" }));
    return (
      <CornerBody
        corner={{ ...c, name: theirs ? `La bibliothèque : ${householdLabel(names.map((n) => n.name))}` : home.members.length > 1 ? "Votre bibliothèque" : "Ta bibliothèque", links: [{ label: theirs ? "Aller dans cette bibliothèque" : "Aller dans ma bibliothèque", href: theirs ? `/bibliotheque/de/${home.members[0]}` : "/bibliotheque" }] }}
        me={data.me}
        home={home.id}
        people={names}
      />
    );
  }
  if (panel.kind === "piece") {
    const list = data.trophies[panel.who ?? ""] ?? [];
    const mine = panel.who === data.me;
    return (
      <>
        <Head>{mine ? "Tes trophées" : `Les trophées : ${person(panel.who ?? "")?.name ?? "un membre"}`}</Head>
        <div className="overflow-y-auto px-5 pb-6">
          {list.length === 0 && <p className="text-sm text-muted">L&apos;étagère attend son premier trophée : un podium à la borne d&apos;arcade, ou un badge.</p>}
          <ul className="vg-shelves">
            {list.map((t) => (
              <li key={t.label}>
                <TrophyArt trophy={t} />
                <span>{t.label}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <LinkButton href="/jeux/arcade">Aller à la borne</LinkButton>
            {panel.who && (
              <LinkButton href={mine ? "/membres/moi" : `/membres/${panel.who}`} variant="ghost">
                {mine ? "Mon profil" : "Voir son profil"}
              </LinkButton>
            )}
          </div>
        </div>
      </>
    );
  }
  if (panel.kind === "asleep") {
    const home = data.homes.find((h) => h.id === panel.home);
    const kid = home?.kids.find((k) => k.id === panel.kid);
    const name = kid?.name ?? person(panel.who ?? "")?.name ?? "Quelqu'un";
    return (
      <>
        <Head>Chut… {name} dort</Head>
        <div className="px-5 pb-6">
          <p className="text-sm text-muted">{kid ? (kid.bed ? `Au lit de ${kid.bed[0]} h à ${kid.bed[1]} h.` : "Au village, les enfants suivent le rythme de la maison.") : "Au village, on dort quand on n'est pas sur le CLHUB."}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {panel.who && <LinkButton href={`/membres/${panel.who}`}>Voir son profil</LinkButton>}
            {kid?.mine && <Button onClick={() => onLook(kid.id)}>Changer son avatar</Button>}
          </div>
          {kid?.mine && !kid.baby && (
            <div className="mt-3">
              <BedtimeChoice kid={kid} />
            </div>
          )}
        </div>
      </>
    );
  }
  if (panel.kind === "wing") return <WingBody id={panel.wing} inside={panel.inside} data={data} />;
  if (panel.kind === "works") return <WorksBody />;
  if (panel.kind === "picture") return <PictureBody key={panel.picture} id={panel.picture} corridor={corridor} engine={engine} onChanged={onCorridor} />;
  if (panel.kind === "grimoire") return <GrimoireBody may={data.woman} engine={engine} onClose={onClose} />;
  if (panel.kind === "circle") return <CircleBody me={data.me} people={data.people.filter((p) => p.id !== data.me).map((p) => ({ id: p.id, name: p.name }))} banners={banners ?? []} onChanged={onBanners} />;
  if (panel.kind === "lay")
    return (
      <LayLightBody
        people={data.people.filter((p) => p.id !== data.me).map((p) => ({ id: p.id, name: p.name }))}
        onLaid={async () => {
          onClose();
          await onLights();
        }}
      />
    );
  if (panel.kind === "bottles") return <BottlesBody bottles={bottles} onChanged={onBottles} />;
  if (panel.kind === "bottle") return <BottleBody key={panel.bottle} bottle={bottles?.found.find((b) => b.id === panel.bottle)} onChanged={onBottles} onClose={onClose} />;
  if (panel.kind === "lights") return <LightsBody lights={lights ?? []} onLight={onLight} />;
  if (panel.kind === "light") {
    const light = lights?.find((l) => l.id === panel.light);
    return light ? (
      <LightBody
        key={light.id}
        light={light}
        onChanged={onLights}
        onGone={async () => {
          onClose();
          await onLights();
        }}
      />
    ) : (
      <Head>Cette lumière s&apos;est éteinte</Head>
    );
  }
  if (panel.kind === "founder") return <FounderBody key={panel.who} id={panel.who} data={data} engine={engine} />;
  if (panel.kind === "hang")
    return <HangBody key={panel.place} place={panel.place} onHung={onHung} />;
  if (panel.kind === "hall") return <HallBody id={panel.hall} onHang={() => onHang(panel.hall)} />;
  if (panel.kind === "work") {
    const work = works?.find((w) => w.id === panel.work);
    if (!work) return <Head>Ce cadre n&apos;est plus accroché</Head>;
    return (
      <WorkBody
        key={work.id}
        work={work}
        onChanged={onMuseum}
        onGone={async () => {
          onClose();
          await onMuseum();
        }}
      />
    );
  }
  if (panel.kind === "say")
    return (
      <>
        <Head>Dire quelque chose</Head>
        <SayBody
          me={data.me}
          current={voice}
          to={panel.to ?? null}
          people={world.people.filter((p) => p.online && p.id !== data.me).map((p) => ({ id: p.id, name: p.name, face: face(p, "h-9 w-9") }))}
          onSay={onSay}
          onDone={onClose}
        />
      </>
    );
  if (panel.kind === "online") {
    const here = world.people.filter((p) => p.online && p.id !== data.me);
    return (
      <>
        <Head>Qui est là ?</Head>
        <div className="overflow-y-auto px-5 pb-6">
          <ul className="divide-y divide-line-soft">
            {here.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 text-sm">
                {face(p)}
                <span className="min-w-0 flex-1">
                  <b className="block truncate">{p.name}</b>
                  <span className="block text-xs text-muted first-letter:uppercase">{p.doing ?? "dans le CLHUB"}</span>
                  {voices[p.id] && <span className="mt-1 block text-sm">💬 {voices[p.id]!.text}</span>}
                </span>
                <span className="flex gap-2">
                  <Button variant="ghost" onClick={() => onSee(p.corner)}>
                    Aller voir
                  </Button>
                  <Button variant="ghost" onClick={() => onTalk(p.id)} aria-label={`Dire quelque chose à ${p.name}`}>
                    💬
                  </Button>
                  <Button variant="ghost" onClick={() => onWave(p.id)} aria-label={`Faire coucou à ${p.name}`}>
                    👋
                  </Button>
                </span>
              </li>
            ))}
            <li className="flex items-center gap-3 py-3 text-sm">
              {face(person(data.me)!)}
              <span>
                <b className="block">Toi</b>
                <span className="block text-xs text-muted">Au village</span>
              </span>
            </li>
          </ul>
          {!here.length && <p className="text-sm text-muted">Personne d&apos;autre pour l&apos;instant. Les autres dorment chez eux : va leur laisser un petit mot.</p>}
        </div>
      </>
    );
  }
  if (panel.kind === "custom" || panel.kind === "household") {
    const mine = data.homes.find((h) => h.members.includes(data.me));
    if (!mine) return null;
    if (panel.kind === "household")
      return (
        <>
          <Head>Le foyer</Head>
          <HouseholdBody data={data} mine={mine} onLook={onLook} onMoved={onClose} />
        </>
      );
    const doors = [
      { where: "in", name: "La maison", src: portraits?.insideThumb(mine.house) },
      { where: "out", name: "Le jardin", src: portraits?.houseThumb(mine.house, 300) },
    ] as const;
    return (
      <>
        <Head>Personnaliser</Head>
        <div className="overflow-y-auto px-5 pb-6">
          <div className="grid grid-cols-2 gap-3">
            {mine.up && doors.map((d) => (
              <button key={d.where} type="button" onClick={() => onDecorate(d.where)} className="overflow-hidden rounded-2xl border border-line bg-surface-raised pb-3 font-bold hover:border-primary/60">
                {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
                {d.src ? <img src={d.src} alt="" className="mb-2 h-32 w-full bg-[#b9cfe6] object-cover" /> : <span className="mb-2 block h-32 w-full bg-[#b9cfe6]" />}
                {d.name}
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-2">
            <RowButton label="Mon avatar" onClick={() => onLook(null)} />
            <RowButton label="Le foyer" note={data.household.length ? "enfants, animaux, toit" : "enfants, animaux"} onClick={onHousehold} />
            <RowButton label={mine.up ? "Changer de terrain" : "Demander un terrain"} note={mine.up ? "pour déménager" : "pour avoir ta maison"} onClick={onMove} />
            {mine.up && data.builder && <RowButton label="Notre bois" note="le terrain d'à côté" onClick={onWood} />}
            <RowButton label="Revoir la découverte" onClick={onReplay} />
          </div>
        </div>
      </>
    );
  }

  if (panel.kind !== "home") return null;
  const home = data.homes.find((h) => h.id === panel.home);
  if (!home) return null;
  const mine = home.members.includes(data.me);
  return (
    <>
      <Head>{title(home)}</Head>
      <div className="overflow-y-auto px-5 pb-6">
        <ul className="divide-y divide-line-soft">
          {home.members.map((id) => {
            const p = person(id);
            return (
              <li key={id} className="flex min-h-13 items-center gap-3 text-sm">
                <Link href={id === data.me ? "/membres/moi" : `/membres/${id}`} className="min-w-0 flex-1 hover:underline">
                  <b className="block truncate">
                    {p?.name}
                    {data.birthdays.includes(id) && <span className="font-semibold"> 🎈 {id === data.me ? "Joyeux anniversaire !" : "C'est son anniversaire !"}</span>}
                  </b>
                  <span className="block text-xs text-muted">{id === data.me ? "Toi" : p?.online ? p.doing : "Pas là en ce moment"}</span>
                </Link>
                {id !== data.me && p?.online && <Here />}
              </li>
            );
          })}
          {home.kids.map((k) => (
            <li key={k.id} className="flex min-h-13 items-center gap-3 text-sm">
              <b className="min-w-0 flex-1 truncate">{k.name}</b>
              {k.mine && !k.baby && (
                <Button variant="ghost" onClick={() => onLook(k.id)}>
                  Changer son avatar
                </Button>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {inside !== home.id && <Button onClick={() => onEnter(home.id)}>{mine ? "Rentrer" : "Y aller"}</Button>}
          <Button variant="ghost" onClick={() => onNotes(home.id)}>
            {mine ? "Les petits mots" : "Laisser un mot"}
          </Button>
          {mine && (
            <Button variant="ghost" onClick={onCustom}>
              Personnaliser
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

const Head = ({ children }: { children: React.ReactNode }) => <h2 className="shrink-0 px-5 pt-4 pr-14 pb-3 font-display text-xl font-extrabold">{children}</h2>;
const RowButton = ({ label, note, onClick }: { label: string; note?: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex min-h-12 items-center justify-between rounded-2xl border border-line px-4 text-left font-semibold hover:border-primary/60">
    {label}
    <span className="text-sm font-normal text-muted">
      {note} <span aria-hidden="true">›</span>
    </span>
  </button>
);
const Here = () => <span title="En ligne" aria-label="En ligne" role="img" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2fd27a]" />;

function CornerBody({ corner, ...at }: { corner: Corner; me: string; home?: string; people?: { id: string; name: string }[] }) {
  return (
    <>
      {corner.look !== "book" && <Head>{corner.name}</Head>}
      <div className={corner.look === "book" ? "flex min-h-0 flex-1 flex-col" : "min-h-0 overflow-y-auto px-5 pb-4"}>
        {corner.text && <p className="mb-4 text-sm text-muted">{corner.text}</p>}
        {corner.list && (
          <ul className="vg-lines divide-y divide-line-soft">
            {corner.list.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group flex min-h-12 items-center gap-3 text-sm font-semibold">
                  <span aria-hidden="true" className="text-2xl">
                    {l.icon}
                  </span>
                  <span className="flex-1 group-hover:underline">{l.label}</span>
                  <span aria-hidden="true" className="text-muted">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {corner.preview && <PreviewBody what={corner.preview} {...at} />}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 border-t border-line-soft px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] empty:border-0">
        {corner.links.map((l, i) => (
          <LinkButton key={l.href} href={l.href} variant={i ? "ghost" : "primary"}>
            {l.label}
          </LinkButton>
        ))}
      </div>
    </>
  );
}

/** Where there is no 3D: who lives where, in words. */
function FlatVillage({ data, free, onRaise }: { data: VillageData; free: number[]; onRaise: ((plot: number) => Promise<unknown>) | null }) {
  const name = (id: string) => data.people.find((p) => p.id === id)?.name ?? "un membre";
  return (
    <div className="absolute inset-0 overflow-y-auto px-5 pt-20 pb-10">
      <div className="mx-auto max-w-md">
        <h2 className="font-display text-2xl font-extrabold">Le village</h2>
        <p className="mt-1 text-sm text-muted">Cet appareil n&apos;affiche pas la 3D : voici les maisons, en toutes lettres.</p>
        {onRaise && (
          <Button className="mt-4" onClick={() => void onRaise(free[0]!)}>
            <span aria-hidden="true">✨</span> Faire apparaître ma maison
          </Button>
        )}
        <ul className="mt-4 divide-y divide-line-soft">
          {data.homes.filter((h) => h.up).map((h) => (
            <li key={h.id} className="flex min-h-13 flex-wrap items-center gap-x-3 py-2 text-sm">
              {h.members.map((id) => (
                <Link key={id} href={`/membres/${id}`} className="font-semibold hover:underline">
                  {name(id)}
                </Link>
              ))}
              {h.kids.length > 0 && <span className="text-muted">{h.kids.map((k) => k.name).join(", ")}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
