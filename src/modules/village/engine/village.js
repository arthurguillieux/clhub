import * as T from "three";
import { aboard, clearSeats, dismissTrain, hearTrain, lendTrain, meetStation, thickAir, trainGroups, trainLife, trainNear, trainScene } from "./train";
import { chestSpot } from "../domain/chests";
import { AGORA_BOARD } from "../domain/catalog";
import { doorstep, entryOf, STAIRS, WELL } from "../domain/house";
import { AT_HOME } from "../domain/whereabouts";
import { besideOf } from "../domain/grove";
import { gateOf, lotOf, PLOT, roads, WAYS } from "../domain/lots";
import { askAhead, askPrograms, forgetPrograms, programsReady } from "./programs";
import { behindDoor, builtBehind, doorLife, dropDoor, openDoor, shutDoor } from "./door";
import { WALLS } from "./greathall";
import { wings } from "./portals";
import { lamp, paintLamps } from "./lamplight";
import { clearQuarters, joinOne, takeApart } from "./quarters";
import { makePace } from "../domain/pace";
import { VILLAGE_CAT } from "../domain/pets";
import { denOf } from "../domain/playground";
import { SITES } from "../domain/sites";
import { newsLife } from "./newslight";
import { ride as mountBike, speedOf } from "./bike";
import { DOORSTEP, LAB_DOOR } from "../domain/train";
import { parkAt } from "../domain/park";
import { answerBand, bandGroups, bandNear, callConcert, concertLife, dismissBand, hearBand, meetBand, tryConcert } from "./concert";
import { callPark, dismissPark, meetPark, parkGroups, parkLife, parkNear, parkSeats } from "./park";
import { callPlay, dismissPlay, gameOf, goPlay, leavePlay, meetPlay, playChoices, playGroups, playLife, seenAt } from "./playthings";
import { AGORA_DOOR, NOTICES, OUTSIDE, SEATS, SHOPS } from "../domain/square";
import { isRoom, ROOMS } from "../domain/rooms";
import { answerRoom, hearRooms, leaveRoom, lendRooms, meetRoom, roomLife, roomScene, showCovers } from "./rooms";
import { DOORS } from "../domain/museum";
import { WILD, rise } from "../domain/wild";
import { AT_GATE, cameBy, EDGE, leadsTo, SWORD } from "../domain/woods";
import { answerProfessor, callProfessor, dismissProfessor, hearProfessor, led, metAtGate, professorLife } from "./professor";
import { SOUTH_ENTRY, southLife, southScene } from "./southroad";
import { AT_GATE as TOWER_GATE, FROM_VILLAGE } from "../domain/east";
import { auraLife, barred, repel, repelled } from "./aura";
import { farAt, farLife, towardsTown } from "./horizon";
import { forest, revealLife } from "./easttower";
import { fightLife, foeAt, hurry, inTower, leaveTower, setFloor, towerEntry, towerScene, walkToDoor } from "./fight";
import { readySound } from "./sound";
import { armourChoice, armourLife, dropArmour, inArmour, suiting, touchArmour } from "./armour";
import { mistLife, sheet as mistSheet, thicken } from "./mist";
import { armed, justTaken, press, swing, swordArm, takingSword } from "./fencing";
import { arriveBy, atEnd, CENTRE, clearWoods, lostScene, meetWoods, stepIn, woodsLife } from "./lostwoods";
import {
  animate,
  bringBack,
  callDog,
  dance,
  dogLife,
  dress,
  fold,
  enter,
  follow,
  layer,
  layShadows,
  leaveStage,
  nearest,
  reached,
  openWays,
  push,
  say,
  somewhere,
  stand,
  turnTo,
  voiced,
  walk,
} from "./actors";
import { appear, cornerOf, face, hearSpots, isHere, isLed, mySpot, sayAgain, sceneName, shadow, vanish } from "./live";
import { crown, drag, drawWall, drop, endWall, grab, holding, layGrid, letGo, mark, slide, startWall, touched } from "./decorate";
import { drawPaint, endPaint, startPaint } from "./paint";
import { blowDust, burst, dots, gone, sweepDust } from "./dust";
import { DG, DM, MAT, PUFF, clamp, fromAfar, linear, now, pick, still, uB, uO, uS } from "./bricks";
import { sitterOf } from "../domain/founders";
import { PICTURES } from "../domain/pictures";
import { LONG, spotOf } from "./corridor";
import { HALL_ENTRY, MID, MUSEUM_DOOR } from "../domain/hall";
import { CORNERS, agoraScene, bandScene, coarse, grounds, homeScene, mine, prune, villageScene } from "./scenes";
import { samples } from "./samples";
import { flying, gestures, hail, heel, hello, masterOf, meet, stroke, tagAlong, tellDog, treat, wait, waveTo } from "./friends";
import { answerPond, clearPond, dismissPond, hearPond, meetPond, pondChoices, pondGroups, pondLife, pondNear, throwBack } from "./fishing";
import { clearIce, iceNear, lace, skateLife, skateTo, skatesToo, skating, trick, unlace } from "./skating";
import { anticsOf } from "./antics";
import { busyWith, getUp, leftAlone, liveAtHome, obey, pose, settleDown, settleIn, takeSeat } from "./life";
import { PIECES } from "./furniture";
import { clearSky, skyLife, skyNear, trySky } from "./heavens";
import { clubbing } from "./nightclub";
import { end as endShake, shakeLife, shaking, startShake } from "./shake";
import { air, airKey, nightOf, sunHeight } from "./sun";
import {
  bandHeight,
  bandWidth,
  extent,
  fit,
  isFit,
  isPhone,
  lens,
  lookAt,
  lookHeight,
  project,
  shift,
  snap,
  space,
  target,
  view, REST } from "./space";
import { busyParty, dressParty, endParty, guestsMost, leaveParty, partyLife, partyThrow, partying, startParty } from "./party";
import { aloft, farthest, land, planetLife, pull, settle } from "./planet";
import { punished } from "./wrath";
import { atTheWater, burnPaper, CORRIDOR, getUpAgain, herEntry, herLife, herScene, herWayOut, inPose, isHers, leaveHers, rehang, settle as takePose, SPRING, TEMPLE } from "./hers";
import { washAway } from "./fresco";
import { HALLWAY, HALLWAY_ENTRY, hallwayFrom, hallwayScene, TO_COME } from "./halls";
import { EMPTY_ENTRY, emptyRoomScene, inEmptyRoom, inShell, SHELL_ENTRY, shellOf, shellScene, shellWayOut } from "./shells";
import { MUSEUM_ENTRY, museumScene } from "./museum";
import { FROM_ROOMS, gazes, recall, WING_ENTRY, wingLife, wingScene } from "./wing";
import { abed, online, together, world } from "./state";
import { costumes, pretend, worn } from "./pretend";
import { hearWatering, tendPlant, wateringLife } from "./watering";
import { catMind, catsLife } from "./cats";
import { climbing, homeHere, offStairs, onThisFloor, takeStairs, topOf } from "./stairs";
import { hearScrubbing, tanksLife } from "./tanks";
import { plantsOf } from "../domain/plants";
import { callCommons, commonsGroups, commonsLife, commonsNear, dismissCommons, doCommons, hearCommons } from "./commons";
import { beastGroups, beastNear, callWild, dismissWild, meetBeast, pinCry, wildLife } from "./wildlife";
import { callWonders, dismissWonders, flipping, hearWonders, meetWonder, runTurkey, settleSnowman, strikeMidnight, turnOver, wonderGroups, wonderNear, wondersLife } from "./wonders";

/**
 * The village itself: one engine for the whole visit, whose picture moves from the home page's band to the
 * full page and back. The page mounts it, gives it who lives there, and hears what is touched.
 */

let host = null;
let stopped = true;
let hidden = false;
/** The library, a place of its own (library.js): only fetched by whoever goes there. */
let books = null;
const fetchLibrary = () => import("./library").then((m) => (books = m));
const inLibrary = () => world.scene.t == "livres" && !!books;
/** What the page listens to: village.d.ts › Listeners. */
let on = {};

// ───────── The picture ─────────

const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
const canvas = renderer.domElement;
canvas.className = "vg-canvas";
canvas.setAttribute("role", "img");
canvas.setAttribute("aria-label", "Le village en trois dimensions");
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
// Reading what the graphics card has to say about each program makes it wait: only while building the village.
renderer.debug.checkShaderErrors = process.env.NODE_ENV != "production";
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
space.autoUpdate = false;
const labels = document.createElement("div");
labels.className = "vg-labels";
layer.el = labels;

const sky = new T.Mesh(
  new T.SphereGeometry(190, 24, 40),
  new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, fog: false, toneMapped: false }),
);
const daylight = new T.HemisphereLight();
const sun = new T.DirectionalLight();
sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 1536 : 2048, coarse ? 1536 : 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
/** Their light is painted ahead (lamplight.js): nothing here for three to count. */
const lamps = [0, 1, 2, 3].map(lamp);
space.add(sky, daylight, sun, sun.target);

// ───────── Fluid first: five levels of finish, chosen by how fast this device really draws ─────────

const QUALITY_KEY = "clhub-village-q";
/** No graphics card: straight to the lightest. */
const SOFT = (() => {
  try {
    const g = renderer.getContext(),
      e = g.getExtension("WEBGL_debug_renderer_info");
    return /swiftshader|llvmpipe|software|basic render/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "");
  } catch {
    return false;
  }
})();
const pace = makePace();
let lastGap = 0;
/** The finish each place was last drawn with. */
const finish = {};
const settlePace = (ms) => pace.settle(now() + ms);
function setLevel(q) {
  pace.level = q;
  const d = devicePixelRatio || 1;
  // On a phone, held closer to the eyes and three times as dense, each step must go unnoticed.
  renderer.setPixelRatio(coarse && !SOFT ? Math.min(d, [1.6, 1.3, 1.05, 0.8, 0.6][q]) : [Math.min(d, 2), Math.min(d, 1), 0.8, 0.65, SOFT ? 0.35 : 0.5][q]);
  renderer.setSize(world.width, world.height, false);
  settlePace(700);
  try {
    localStorage.setItem(QUALITY_KEY, String(q));
  } catch {}
}
/** The screen's own rhythm, in ms between two pictures: a phone saving its battery only shows 30 a second, whatever we draw. */
let rhythm = 16;
export const setRhythm = (ms) => (rhythm = ms);
function judge(t) {
  const g = t - lastGap;
  lastGap = t;
  if (SOFT) return;
  const next = pace.heard(g, t, rhythm);
  if (next != null) setLevel(next);
}
/** How long between two pictures: on battery and slow devices, fewer. */
const beatOf = () => (SOFT ? 400 : pace.level == 4 && pace.crawls ? 150 : pace.level > 2 || (coarse && world.scene.t == "band") ? 30 : 0);

function measure() {
  const w = host?.clientWidth || 800,
    h = host?.clientHeight || 220;
  if (w != world.width || h != world.height || lens.aspect != w / h) {
    Object.assign(world, { width: w, height: h });
    renderer.setSize(w, h, false);
    lens.aspect = w / h;
  }
  lens.updateProjectionMatrix();
}

// ───────── The stage ─────────

let smoke = null;
let flakes = null;
let signs = [];

/** The museum's scenes: the founders' wing (-1), her rooms (-2 to -5), the corridor of the halls (-6), what waits for an idea (shells.js), then every room of the halls. */
const museumAt = (i) => (inShell(i) != null ? shellScene(i) : inEmptyRoom(i) != null ? emptyRoomScene(TO_COME[inEmptyRoom(i)]) : i == HALLWAY ? hallwayScene() : i <= TEMPLE ? herScene(i) : i < 0 ? wingScene() : museumScene(i));
const museumIn = (i) => (inShell(i) != null ? SHELL_ENTRY : inEmptyRoom(i) != null ? EMPTY_ENTRY : i == HALLWAY ? HALLWAY_ENTRY : i <= TEMPLE ? herEntry(i) : i < 0 ? WING_ENTRY : MUSEUM_ENTRY);
function light() {
  const m = air(),
    bd = world.scene.t == "band",
    // Out of doors, the season's own light.
    south = isAway(),
    inn = world.scene.t != "village" && !bd && !south,
    c = inn || bd || south ? [world.stage.w / 2, bd ? 6 : world.stage.h / 2] : away ? [20, -27] : [(world.bounds.x0 + world.bounds.x1) / 2, (world.bounds.y0 + world.bounds.y1) / 2];
  daylight.color.set(inn ? (m.lit ? "#ffe9d2" : "#f4f4ff") : m.hs);
  daylight.groundColor.set(inn ? "#c99f86" : m.hg);
  daylight.intensity = inn ? (m.night || world.season == "hall" ? 0.36 : m.lit ? 0.46 : 0.66) : m.hi;
  sun.color.set(inn ? (m.lit ? "#ffd9b0" : "#fff1d8") : m.sc);
  sun.intensity = inn ? (m.night || world.season == "hall" ? 0.42 : m.lit ? 0.62 : 1.05) : m.si;
  // The great hall keeps its shadows: less from everywhere, more from its fires.
  const temple = isHers();
  if (temple) {
    daylight.color.set("#ffd0b0");
    daylight.groundColor.set("#6b2a2a");
    daylight.intensity = 0.4;
    sun.color.set("#ffc08a");
    sun.intensity = 0.46;
  }
  const hall = world.scene.t == "agora" || temple;
  if (hall && m.lit) {
    daylight.intensity *= 0.82;
    sun.intensity *= 0.72;
  }
  const mood = world.stage.mood;
  if (mood) {
    daylight.color.set(mood.sky);
    daylight.groundColor.set(mood.low);
    daylight.intensity = mood.day;
    sun.color.set(mood.sun);
    sun.intensity = mood.shine;
  }
  const o = inn ? [9, 26, 17] : m.sp;
  sun.position.set(c[0] + o[0], o[1], c[1] + o[2]);
  sun.target.position.set(c[0], 0, c[1]);
  sun.target.updateMatrixWorld();
  const s = sun.shadow.camera,
    q = bd ? world.stage.w * 0.56 : south ? Math.max(32, world.stage.h / 2 + 2) : inn ? Math.max(world.stage.w, world.stage.h) * 0.62 + 2 : away ? 40 : Math.min(54, Math.hypot(world.bounds.x1 - world.bounds.x0, world.bounds.y1 - world.bounds.y0) / 2 + 2);
  s.left = s.bottom = -q;
  s.right = s.top = q;
  s.near = 1;
  s.far = 110;
  // As much room as one square of the shadow is wide: less, and what the light grazes is hatched, most of all on a phone.
  sun.shadow.normalBias = Math.max(0.02, ((2 * q) / sun.shadow.mapSize.x) * 1.1);
  s.updateProjectionMatrix();
  // A place with a mist of its own: nothing of the sky.
  const { back } = world.stage;
  sky.visible = !back;
  space.background = back ?? null;
  renderer.toneMappingExposure = back ? 1.25 : inn ? 1.05 : m.ex;
  uO.value = inn ? 0.8 : m.glow;
  MAT.po.opacity = inn ? 0.35 : 0.42 * m.glow;
  MAT.dm.emissiveIntensity = m.lit ? 0.5 : 0.05;
  const wood = world.scene.t == "bois";
  // Deep inside the Agora, nothing of the sky.
  const { dark } = world.stage;
  const A = linear(dark ?? (wood ? "#0d2826" : m.hor)),
    Bc = linear(dark ?? (wood ? "#081a1a" : m.top)),
    g = sky.geometry,
    p = g.attributes.position,
    k = [];
  // Seen from above, the village only shows the bottom of the sky: the evening comes down lower there.
  const [low, high] = world.scene.t == "village" ? [-22, 40] : world.scene.t == "agora" ? [-10, 60] : [0, 110];
  // Through the dome one sees the sky itself, not the glow of its edge.
  if (world.scene.t == "agora") A.lerp(Bc, m.lit ? 0.62 : 0.35);
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(1, (p.getY(i) - low) / (high - low))),
      q = A.clone().lerp(Bc, Math.pow(t, 0.7));
    k.push(q.r, q.g, q.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(k, 3));
  space.fog = new T.Fog(new T.Color(dark ?? (inn && m.lit ? nightOf(m) : m.hor)), inn ? 48 : 78, inn ? 110 : 175);
  // Under those trees it is always the same hour.
  if (world.scene.t == "bois") {
    space.fog = new T.Fog(new T.Color("#0d2826"), 26, 52);
    daylight.color.set("#a9e4d2");
    daylight.groundColor.set("#2c5a4c");
    daylight.intensity = 0.62;
    sun.color.set("#d9f2d0");
    sun.intensity = 0.62;
    sun.position.set(c[0] - 7, 24, c[1] + 9);
    uO.value = 1.1;
  }
  if (mood) space.fog = new T.Fog(new T.Color(mood.fog), 40, 95);
  const L = (world.stage.LT || [])
    .slice()
    .sort((a, b) => (b[3] == "#ff8a3a") - (a[3] == "#ff8a3a"))
    .slice(0, 4);
  lamps.forEach((l, i) => {
    const q = L[i];
    l.intensity = q ? (m.lit || temple ? (hall ? 2.6 : 1.9) : 0.5) : 0;
    l.distance = mood ? mood.far : hall ? 13 : 9;
    if (mood && q) l.intensity = mood.lamp;
    if (q?.[4]) l.intensity *= q[4];
    if (q) {
      l.color.set(q[3]);
      l.position.set(q[0], q[2] + 0.25, q[1]);
    }
  });
}

const discard = (g) =>
  g.traverse((o) => {
    if (o.geometry && o.geometry != DG) o.geometry.dispose();
    if (o.isMesh && o.geometry == DG && o.material.map && !Object.values(DM).includes(o.material)) {
      o.material.map.dispose();
      o.material.dispose();
    }
  });
/** Whether something of the village still has to be put together (quarters.js), and what is about to move there, that can't be. */
let joinDue = false;
const moving_ = () => world.edit || popping || magic || flipping();
const comeApart = () => (takeApart(), (joinDue = true));
/** `most`: for how long at a stretch, in ms. */
function joinUp(most) {
  if (!joinDue || world.scene.t != "village") return void (joinDue = false);
  if (moving_()) return;
  const until = now() + most;
  while ((joinDue = joinOne(world.stage.quarters, discard)) && now() < until);
}
/** Takes the scenery down. */
function strike() {
  takeApart();
  (world.stage.G ?? []).forEach((g) => {
    space.remove(g);
    if (!g.userData.kept && !Object.values(grounds).includes(g)) discard(g);
  });
  world.stage = {};
}

/** Sets the stage again for the current scene. Those on it stay. */
/** Where the way out of here leads, said at its door and by the button in front of it. */
function wayBack() {
  const { t, i } = world.scene;
  if (t == "sud" || t == "est") return ["Le village", "Retourner au village"];
  if (t == "agora" || t == "home" || t == "salle") return ["Sortir au village", "Sortir au village"];
  if (isHers()) return i == TEMPLE ? ["Retour à l'Agora", "Retourner à l'Agora"] : i == CORRIDOR ? ["Retour à la Fureur", "Retourner dans la Fureur"] : ["Retour au temple", "Retourner au temple"];
  if (i >= 0 || inEmptyRoom() != null) return ["Retour au couloir", "Retourner dans le couloir des salles"];
  return i == HALLWAY && world.founders.length ? ["L'aile des fondateurs", "Retourner dans l'aile des fondateurs"] : ["Retour à l'Agora", "Retourner à l'Agora"];
}
function signOut(stage) {
  const [x, y] = stage.exit,
    [short, n] = wayBack();
  // On the ground in front of it, so as to hide nobody.
  const inWall = stage.side == "w";
  stage.labs.push({ x: inWall ? 0.2 : x + 0.5, y: inWall ? y + 0.5 : y + 2.4, z: inWall ? 3.7 : 0, n: short, t: "dehors", c: "zn out", col: "#fff2c8", al: n });
  if (!stage.acts.some((a) => a.t == "ville")) stage.acts.push({ x, y, t: "ville", n, rd: 1.6 });
}
/**
 * A place just entered is drawn whole once, even what is behind one's back: the graphics card receives everything while one
 * arrives, rather than bit by bit, with a jolt each time, as soon as one turns around.
 */
let unseen = true;
function everything() {
  const all = [];
  space.traverse((o) => {
    if (!o.geometry || !o.frustumCulled) return;
    o.frustumCulled = false;
    all.push(o);
  });
  return all;
}
function build() {
  if (latest) known = sceneryOf(latest);
  knownLit = litHomes();
  litDue = false;
  pace.elsewhere();
  settlePace(1300);
  strike();
  // One ground is kept, this season's at this hour: it is the heaviest thing there is.
  for (const k in grounds)
    if (k != airKey()) {
      grounds[k].traverse((o) => o.geometry && o.geometry.dispose());
      delete grounds[k];
    }
  const { t, i, up } = world.scene;
  const stage = (world.stage = t == "band" ? fromAfar(bandScene) : t == "village" ? fromAfar(villageScene) : t == "agora" ? agoraScene() : t == "musee" ? museumAt(i) : t == "bois" ? lostScene(world.scene) : t == "sud" ? southScene() : t == "est" ? forest() : t == "train" ? trainScene() : t == "tour" ? towerScene() : t == "livres" ? books.libraryScene(renderer) : t == "salle" ? roomScene(i) : homeScene(i, up));
  if (stage.exit) signOut(stage);
  prune(discard);
  stage.G.forEach((g) => space.add(g));
  if ((joinDue = t == "village")) {
    clearQuarters(stage.quarters, discard);
    // Behind a door, before the graphics card receives the pieces one by one; otherwise what stood already, and the rest when I stand still.
    joinUp(behindDoor() ? 4000 : 0);
  }
  layGrid();
  openWays(t == "band" ? null : t == "home" ? entryOf(homeHere()) : t == "village" ? AGORA_DOOR : t == "musee" ? museumIn(i) : t == "bois" ? arriveBy(cameBy(world.scene)) : t == "sud" ? SOUTH_ENTRY : t == "est" ? FROM_VILLAGE : t == "tour" || t == "train" || t == "livres" ? null : t == "salle" ? ROOMS[i].exit : HALL_ENTRY);
  settleDown();
  world.cast.forEach((q) => {
    if (t != "band" && !isLed(q)) bringBack(q);
  });
  light();
  smoke = gone(smoke);
  flakes = gone(flakes);
  if (stage.smoke?.length) smoke = dots(stage.smoke.length * 6, PUFF, () => [0, 0, 0, 0.5, air().lit ? "#8e8fae" : "#e8eef6"]);
  if (stage.snow && !still) {
    const leaves = stage.snow == 2;
    const n = leaves ? 160 : coarse ? 350 : 700;
    flakes = dots(n, PUFF, (j) => [0, 0, 0, leaves ? 0.2 : 0.09 + (j % 4) * 0.025, leaves ? ["#e0802e", "#b4552d", "#d9a92e"][j % 3] : "#ffffff"]);
    flakes.userData.r = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), 0.6 + Math.random() * 0.8]);
  }
  pointed = null;
  canvas.style.cursor = "";
  labels.replaceChildren();
  signs = stage.labs.map((l) => {
    const e = document.createElement(l.t && t != "band" ? "button" : "span");
    e.className =
      "vg-lb " +
      (l.c ?? "")
        .split(" ")
        .filter(Boolean)
        .map((c) => "vg-" + c)
        .join(" ");
    e.textContent = l.n;
    if (l.by) {
      const by = document.createElement("small");
      by.textContent = l.by;
      e.append(by);
    }
    if (l.paper) e.style.background = l.paper;
    if (l.al) e.setAttribute("aria-label", l.al);
    if (l.col) e.style.color = l.col;
    if (l.t && t != "band") {
      e.type = "button";
      e.onclick = () => ask(l.t);
    }
    labels.append(e);
    return { e, x: l.x, y: l.y, z: l.z, t: l.t, inside: l.inside, out: /\bout\b/.test(l.c ?? "") };
  });
  nameAgora();
  world.cast.forEach(dress);
  callWild();
  callCommons();
  callWonders();
  callPark();
  callConcert();
  callPlay();
  dressParty();
  lightUp();
  mark();
  shadowsDue = true;
}

// ───────── Going somewhere ─────────

/** New Year's Eve: nobody is missing, asleep or not. Those who are really there first. */
const others = () =>
  partying() ? world.people.filter((q) => q != world.me).sort((a, b) => Number(!!b.on) - Number(!!a.on)) : world.people.filter((q) => q != world.me && q.on);
/** Whoever is busy somewhere in the club is in the matching corner of the Agora, and so neither in the streets nor at home. */
const inside = (q) => q != world.me && q.on && !!cornerOf(q) && cornerOf(q) != AT_HOME && !OUTSIDE.includes(cornerOf(q));
/** In their own house: neither in the streets nor in the band. */
const housed = (q) => q != world.me && q.on && cornerOf(q) == AT_HOME;
/** Out of the village, on the ways that lead elsewhere. */
const isAway = () => ["sud", "est", "tour"].includes(world.scene.t);
const belongs = (q) => {
  const { t, i } = world.scene;
  if (q == world.me || q.npc || q.kid || q.dog || shaking()) return true;
  // Everyone climbs a tower of their own.
  if (t == "tour" || t == "train") return false;
  if (isLed(q) && q.on && t != "band" && !partying()) return isHere(q);
  if (t == "musee" || t == "bois" || t == "livres" || isAway()) return false;
  if (t == "salle") return q.on && !partying() && cornerOf(q) == i;
  if (partying() && (t == "agora" || t == "village")) return t == "agora";
  if (!q.on) return false;
  if (world.scene.up) return false;
  if (housed(q)) return t == "home" && world.homes[i].who.includes(q.id);
  return t == "band" || (t == "agora" ? inside(q) : !inside(q) && (t != "home" || world.homes[i].who.includes(q.id)));
};
/** The middle of someone's corner, in cells. */
const cornerAt = (q) => {
  const [, , x, y] = CORNERS[q.corner] ?? CORNERS.fete;
  return [Math.floor(x), Math.floor(y)];
};
/** Whoever plays or reads elsewhere in the club sits at a table of the square; those who look at the dates stand before the board. */
function sitOut(q, there) {
  if (OUTSIDE.includes(q.corner) && world.scene.t == "village" && !partying()) {
    if (q.corner == "affiche") return there ? enter(q, NOTICES.at[0] + (q.n.length % 2), NOTICES.at[1]) : walk(q, ...NOTICES.at);
    if (q.corner == "labo") return there ? enter(q, LAB_DOOR[0] + 2, LAB_DOOR[1] + 1) : walk(q, LAB_DOOR[0] + 2, LAB_DOOR[1] + 1);
    // No table before L'Atelier: one looks through its window.
    if (q.corner == "atelier") {
      const [x, y] = SHOPS.atelier.at;
      return there ? enter(q, x + 1, y + (q.n.length % 2)) : walk(q, x + 1, y);
    }
    for (const s of SEATS) if (s.z == q.corner && takeSeat(q, s, there)) return;
  }
}
/** That night they are a little everywhere. */
const anyCorner = (n) => Object.keys(CORNERS)[n % Object.keys(CORNERS).length];
/** The children and the dogs come too, as long as this device can draw them. */
function callFamilies() {
  const room = guestsMost() - world.cast.length;
  world.homes
    .flatMap((h) => [...kidsOut(h), ...h.dogs.slice(0, 1)])
    .slice(0, Math.max(0, room))
    .forEach((q, n) => {
      if (q.dog) return callDog(q, ...somewhere());
      q.corner = anyCorner(n + 2);
      enter(q, ...somewhere());
    });
}
/** The sign of the Agora says who is in there. */
function nameAgora() {
  for (const { e, inside: sign } of signs) {
    if (!sign) continue;
    // Of a shop: those whose own page says they are in it; the others are at its tables, outside.
    const names = others().filter((q) => (sign == "agora" ? inside(q) : isLed(q) && cornerOf(q) == sign)).map((q) => q.n);
    e.querySelector("small")?.remove();
    if (!names.length) continue;
    const who = document.createElement("small");
    who.textContent = " " + names.slice(0, 3).join(", ") + (names.length > 3 ? ` et ${names.length - 3} autre${names.length > 4 ? "s" : ""}` : "");
    e.append(who);
  }
}
const kidsOut = (h) => h.kids.filter((k) => !k.baby);
/** Those who are up: their house is, and it isn't their bedtime. */
const kidsUp = (h) => (awake(h) ? kidsOut(h).filter((k) => !abed(k)) : []);
const awake = (h) => h.who.some(online);
/** The way out of the Agora, onto the road; and the way in, seen from inside. */
/** The cells in front of a house's door, in the village. */
const doorOf = (i) => {
  const [x, y] = doorstep(world.homes[i])[0];
  return [world.lots[i][0] + x, world.lots[i][1] + y];
};

/** Which part of the museum, for the page to say where I am. */
const partOf = () => (world.scene.t == "livres" ? "bibliotheque" : world.scene.t != "musee" ? null : isHers() ? "sekhmet" : inShell() != null || inEmptyRoom() != null ? "chantier" : "musee");

/** What the door to a place looks like, and what is written on it. */
function doorTo({ t, i }) {
  const from = world.scene;
  if (t == "bois" || t == "sud" || t == "est") return ["leaves", { bois: "Les Bois perdus", sud: "La route du sud", est: "La route de l'est" }[t]];
  if (t == "salle") return [i, ROOMS[i].n];
  if (t == "home") return ["home", labelOf(i)];
  if (t == "agora") return ["hall", "L'Agora"];
  // From the shelves to the labyrinth and back: one goes through the light.
  if (t == "livres") return from.t == "livres" ? ["gold", ""] : ["books", "La bibliothèque"];
  if (t == "musee") return ["hall", i < -1 ? "" : "Le musée"];
  // Out through the door one is behind.
  return [from.t == "salle" ? from.i : from.t == "agora" || from.t == "musee" ? "hall" : from.t == "home" ? "home" : "leaves", "Le village"];
}
const labelOf = (i) => { const h = world.homes[i]; return h ? (h.who.includes(world.me.id) ? "Chez toi" : "Chez " + together(h.names)) : ""; };
/** Through a door: it shuts, one is elsewhere, and it opens when all is ready there. */
function travel(scene, at) {
  if (behindDoor()) return;
  if (scene.t == "home" && !world.homes[scene.i]?.up) scene = { t: "village" };
  obey();
  const from = world.scene;
  onOpening = null;
  shutDoor(host, ...doorTo(scene), () => {
    if (stopped) return dropDoor();
    const enter = () => {
      if (stopped) return;
      if (world.scene == from) go(scene, at);
      askPrograms(renderer);
      builtBehind();
    };
    if (scene.t != "livres" || books) return enter();
    fetchLibrary().then(enter, () => {
      if (stopped) return;
      openDoor();
      say(world.me, "🤔 La porte résiste. Je réessaie dans un instant.", 4200);
    });
  });
}
export function go(scene, at, evening = false) {
  if (scene.t == "home" && !world.homes[scene.i]?.up) scene = { t: "village" };
  if (scene.up && !topOf(world.homes[scene.i])) scene = { t: "home", i: scene.i };
  obey();
  offStairs();
  getUpAgain(false);
  endShake(true);
  leaveParty();
  clearIce();
  clearPond();
  clearWoods();
  leaveRoom();
  if (scene.t != "tour") leaveTower();
  dropArmour();
  dismissProfessor();
  before = null;
  sky.material.color.setScalar(1);
  sweepDust();
  clearSeats();
  if (world.scene.t != scene.t) {
    settleSnowman();
    // Each place has its own finish: what was too much in one says little of another.
    if (!SOFT) {
      finish[world.scene.t] = pace.level;
      const fine = finish[scene.t] ?? Math.max(0, pace.level - 1);
      if (fine != pace.level) setLevel(fine);
    }
  }
  world.evening = evening;
  world.scene = scene;
  if (scene.t != "village") ride(false);
  since = stirred = now();
  unseen = true;
  canvas.style.touchAction = scene.t == "band" ? "pan-y" : "none";
  lens.fov = scene.t == "band" ? 6 : scene.t == "agora" ? 38 : scene.t == "livres" ? books.wide() : 28;
  lens.near = scene.t == "livres" ? 0.1 : 0.5;
  measure();
  stopEditing();
  world.cast.forEach((q) => leaveStage(q));
  world.cast = [];
  /** Those who are led by themselves are where they are; the others, wherever this puts them. */
  const come = (q, put) => (isLed(q) && !partying() ? appear(q) : put(q));
  keys.clear();
  build();
  if (!isHers()) leaveHers();
  if (scene.t != "livres") books?.leaveLibrary();
  // The Agora is entered from the south, the museum right opposite: one looks at it straight ahead.
  Object.assign(target, scene.t == "agora" ? REST() : { a: 0.78, p: scene.t == "village" ? 0.52 : 0.66, u: 0, ...world.stage.look });
  const { me, stage, homes } = world;
  if (scene.t == "band") {
    // Those of my house and of the one beside it first: on a phone there is room for three.
    const seen = [mine(), world.guest].flatMap((i) => homes[i]?.who ?? []);
    const those = others()
      .sort((a, b) => seen.includes(b.id) - seen.includes(a.id))
      .slice(0, isPhone() ? 3 : 14);
    const n = those.length + 1,
      middle = Math.round((world.band.cx / stage.w) * n - 0.5);
    me.moved = false;
    // Those in the Agora stand the closest to it.
    const free = Array.from({ length: n }, (_, i) => i).filter((i) => i != middle).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
    const outside = those.filter((q) => !inside(q));
    const places = new Map([[me, middle], ...those.filter(inside).map((q) => [q, free.shift()])]);
    free.sort((a, b) => a - b).forEach((place, i) => places.set(outside[i], place));
    [me, ...those].forEach((q, i) => {
      const place = places.get(q);
      enter(q, clamp(Math.round(((place + 0.5) * stage.w) / n), 1, stage.w - 2), 9 + (i % 2));
      q.hx = q.x;
      q.a = 0;
    });
    homes.forEach((h, i) => {
      const door = stage.acts.find((a) => a.t == "enter:" + i);
      if (door && h.dogs[0] && awake(h)) callDog(h.dogs[0], clamp(Math.round(door.x) + 2, 1, stage.w - 2), 9);
    });
  } else if (scene.t == "village") {
    enter(me, ...(at ?? (mine() < 0 ? AGORA_DOOR : doorOf(mine()))));
    const spots = [
      [12, 12],
      [30, 18],
      [21, 29],
      [30, 34],
      [12, 36],
      [30, 4],
      [4, 12],
      [12, 22],
      [30, 24],
      [38, 30],
    ];
    others()
      .filter(belongs)
      .slice(0, coarse ? 7 : 12)
      .forEach((q, i) => come(q, () => (enter(q, ...spots[i % spots.length]), sitOut(q, true))));
    homes.forEach((h, i) => {
      if (!awake(h)) return;
      const [x, y] = doorOf(i);
      const near = h.dogs[0] && masterOf(h.dogs[0]) == me ? [Math.round(me.x), Math.round(me.y)] : [x, y];
      if (h.dogs[0]) callDog(h.dogs[0], near[0] + 1, near[1] + 1);
      kidsUp(h)
        .slice(0, 3)
        .forEach((k, j) => (Math.random() < 0.6 && goPlay(k, true)) || enter(k, x + 2 + j, y));
    });
  } else if (scene.t == "musee") {
    enter(me, ...(at ?? museumIn(scene.i)));
    others().filter(belongs).slice(0, 12).forEach(appear);
  } else if (scene.t == "bois" || isAway()) {
    enter(me, ...(at ?? (scene.t == "sud" ? SOUTH_ENTRY : scene.t == "est" ? FROM_VILLAGE : scene.t == "tour" ? towerEntry() : arriveBy(cameBy(scene)))));
    others().filter(belongs).slice(0, 12).forEach(appear);
  } else if (scene.t == "livres") {
    books.arrive(me);
    world.cast.push(me);
    dress(me);
    others().filter(belongs).slice(0, 12).forEach(appear);
    if (books.storey()) say(me, books.storey(), 3200);
    else if (scene.maze) say(me, "Les portes dorées ramènent à la bibliothèque.", 5200);
  } else if (scene.t == "train") enter(me, 0, 0);
  else if (scene.t == "salle") {
    enter(me, ...(at ?? ROOMS[scene.i].exit));
    others()
      .filter(belongs)
      .slice(0, 12)
      .forEach((q) => come(q, () => settleIn(q, ROOMS[scene.i].counter.at)));
  } else if (scene.t == "agora") {
    enter(me, ...(at ?? HALL_ENTRY));
    others()
      .filter(belongs)
      .slice(0, partying() ? guestsMost() : 12)
      .forEach((q, n) => {
        if (partying()) q.corner = anyCorner(n);
        come(q, () => settleIn(q, cornerAt(q)));
      });
    if (partying()) callFamilies();
  } else {
    const h = homes[scene.i];
    enter(me, ...(at ?? entryOf(homeHere())));
    // A dog climbs the stairs behind its master, nobody else.
    h.dogs.slice(0, 1).forEach((d) => (!scene.up || masterOf(d) == me) && callDog(d, ...somewhere()));
    kidsUp(h).forEach((k) => onThisFloor(k.id) && enter(k, ...somewhere()));
    // Those who live here, and those who have come to see them.
    others()
      .filter(belongs)
      .slice(0, 12)
      .forEach((q) => come(q, () => enter(q, ...somewhere())));
  }
  if (scene.t != "band" && scene.t != "livres") me.a = scene.t == "village" ? 0.6 : Math.PI;
  fit();
  snap();
  arrival = 0;
  labels.classList.toggle("vg-arriving", !!arrival);
  near = null;
  if (scene.t == "village" && !evening) turnOver();
  if (flipping()) comeApart();
  on.onNear?.(null);
  on.onScene?.({ t: scene.t, home: scene.t == "home" ? homes[scene.i].id : null, part: scene.t == "salle" ? scene.i : partOf() });
}

// ───────── Decorating my home ─────────

/** Something was dropped, and the page hasn't answered yet. */
let loose = false;
function stopEditing() {
  world.edit = world.sel = null;
  loose = world.growing = world.walling = false;
  world.paint = null;
  canvas.style.cursor = "";
  endWall();
  endPaint();
  letGo();
  mark();
  layGrid();
  labels.classList.remove("vg-editing");
}
/** « out »: my plot; « in »: my rooms; null: done. Goes there first. */
export function setEdit(mode, up = !!world.scene.up) {
  const { t, i } = world.scene;
  if (mode == "out" && t != "village") go({ t: "village" });
  if (mode == "in" && (t != "home" || i != mine() || up != !!world.scene.up)) go({ t: "home", i: mine(), up });
  stopEditing();
  world.edit = mode;
  labels.classList.toggle("vg-editing", !!mode);
  keys.clear();
  near = null;
  on.onNear?.(null);
  build();
  target.p = mode == "out" ? 0.82 : mode ? 0.86 : world.scene.t == "village" ? 0.52 : 0.66;
  fit();
}
export const isUp = () => !!world.scene.up;
/** Where I look from, in one word: the place, then what the camera is over, its turn, its tilt and how far it is. */
export const viewpoint = () => [sceneName(), ...[view.x, view.y, view.a, view.p, view.d].map((v) => +v.toFixed(2))].join(",");
/** Shows where a room can be added. */
export function setGrowing(yes) {
  world.growing = yes;
  build();
  fit();
}
/** Building walls inside: a finger draws them, or takes down those it goes over. */
export function setWalling(yes) {
  if (world.walling == yes) return;
  world.walling = yes;
  endWall();
  if (world.edit != "in") return;
  build();
}
/** Painting inside: what the finger paints, or null. */
export function setPaint(paint) {
  const windows = (p) => p?.what == "windows",
    marked = windows(world.paint) != windows(paint);
  world.paint = paint;
  endPaint();
  // Those of the low walls show, or no longer.
  if (marked && world.edit == "in") build();
  canvas.style.cursor = paint ? "crosshair" : "";
}
export function select(tag) {
  world.sel = tag;
  mark();
}
/** On the grid, or anywhere. */
export function setGrid(yes) {
  world.grid = yes;
  layGrid();
  mark();
}
function choose(tag) {
  // The floor beside a piece lets go of it; touched again, it is the room that is chosen.
  if (tag?.startsWith("room:") && /^it:/.test(world.sel)) tag = null;
  if (tag == world.sel) return;
  select(tag);
  on.onSelect?.(tag);
}
/** What was dropped goes back where it was: the page found it no place. */
export function putBack() {
  loose = false;
  mark();
}
/** Where one is looking, in cells of my plot or of my rooms: a new piece goes there. In front of the house, outside. */
export function spot() {
  if (world.edit != "out") return [view.x, view.y];
  const [x, y] = world.lots[mine()];
  return [view.x - x + Math.sin(view.a) * 4, view.y - y + Math.cos(view.a) * 4].map((v) => clamp(v, 1, PLOT - 1));
}
/** An arrow of the keyboard, seen from where the camera is: the nearest direction of the grid. */
export function nudge(k) {
  const [kx, ky] = { r: [1, 0], l: [-1, 0], u: [0, 1], d: [0, -1] }[k],
    s = Math.sin(target.a),
    c = Math.cos(target.a),
    dx = kx * c - ky * s,
    dy = -kx * s - ky * c;
  // On the diagonal, each arrow keeps its own axis.
  on.onNudge?.(...(Math.abs(dx) > Math.abs(dy) + 0.02 || (Math.abs(Math.abs(dx) - Math.abs(dy)) <= 0.02 && kx) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]));
}

/** Out in the nature: the shadows are drawn there, and one looks from higher up, over the trees. */
let away = false;
function outOrIn() {
  const { me, scene, edit } = world,
    out = scene.t == "village" && !edit && me.y < (away ? WILD.y1 - 2 : WILD.y1 - 4);
  if (out == away) return;
  away = out;
  before = null;
  if (scene.t != "village") return;
  if (looking()) return light(), void (shadowsDue = true);
  target.p = out ? 0.88 : 0.52;
  target.d = out ? Math.min(target.d, 27) : Math.max(target.d, 34);
  target.follow = true;
  light();
  shadowsDue = true;
}
/** From the top of the hill, the whole village at one's feet. */
function admire() {
  remember("Redescendre");
  target.follow = false;
  Object.assign(target, { x: 21, y: 16, d: isPhone() ? 105 : 84, a: Math.PI - 0.55, p: 0.5 });
}

/** Where one was looking from, before the sky or the view: a button brings it back, as long as nobody has turned the view by hand. */
let before = null;
const remember = (n) => (before = { n, p: null, was: before?.was ?? { x: target.x, y: target.y, d: target.d, a: target.a, p: target.p, u: target.u, follow: target.follow } });
function lookBack() {
  if (!before) return null;
  before.p ??= target.p;
  if (Math.abs(target.p - before.p) < 0.12) return { t: "back", n: before.n };
  before = null;
  return null;
}
function comeBack() {
  const { was } = before ?? {};
  before = null;
  if (was) Object.assign(target, was);
}
/** Nearer, right before a picture. */
function lookClose({ x, y, z, a }) {
  remember("Reprendre la balade");
  target.follow = false;
  Object.assign(target, { x, y, d: 6.4, a, p: 0.1, u: z });
}
/** The eye goes up: a wish for the star, a while for the rest. */
function lookUp(k) {
  if (k == "voeu") say(world.me, "✨ …", 3000);
  else {
    remember("Baisser les yeux");
    target.follow = true;
    Object.assign(target, { d: 26, p: 0.16 });
  }
  found(k);
}

/** The road one went east by: one comes back by it. */
let eastWay = WAYS[1];
/** Something was touched, or chosen when near it: « enter:2 », « it:5 », « z:salon »… */
/** What is asked while the door hides the place isn't lost: it is done as soon as it opens. */
let onOpening = null;
function ask(t) {
  if (behindDoor()) onOpening = () => ask(t);
  else touch(t);
}
function touch(t) {
  if (world.scene.t == "band" && t == "chest") return on.onOpen?.({ kind: "chest" });
  if (world.scene.t == "band") return on.onEnter?.(t.startsWith("enter:") ? world.homes[+t.slice(6)].id : null);
  const [k, a] = [t.slice(0, (t + ":").indexOf(":")), t.slice(t.indexOf(":") + 1)];
  const home = homeHere();
  if (k == "new") return on.onRoom?.(...a.split(":").map(Number));
  if (world.edit || shaking() || takingSword() || suiting() || punished() || led() || repelled() || climbing() || aboard() || behindDoor()) return;
  if (k == "livres") return travel({ t: "livres" });
  if (inLibrary()) return meetLibrary(k, a);
  if (k == "train") return on.onBoard?.();
  if (k == "gare" && a == "porte") return travel({ t: "salle", i: "labo" });
  if (meetStation(k, a, walk)) return;
  if (k == "bois") return cross();
  if (k == "sud") return travel({ t: "sud" });
  if (k == "est" || k == "aura") eastWay = +a;
  if (k == "est") return travel({ t: "est" });
  if (k == "aura") return repel(() => on.onOpen?.({ kind: "aura" }));
  if (k == "tour" || k == "plaque") return on.onOpen?.({ kind: k == "tour" ? "tower" : "stone" });
  if (k == "heros") return on.onOpen?.({ kind: "hero", hero: a });
  if (k == "lire") return on.onOpen?.({ kind: "plate", plate: a });
  if (k == "armure" || (inArmour() && a.startsWith("armure"))) return touchArmour(+a || 0);
  if (k == "aller") return walkThrough(a);
  if (k == "coup") return swing();
  if (k == "marches") return takeStairs(go);
  if (world.scene.t == "bois" && meetWoods(k)) return;
  // Done looking at that picture, or at the village from up there: what one does next must be seen.
  if (before && !target.follow && !["back", "view", "sky", "maire", "stand"].includes(k)) comeBack();
  if (k != "pose") getUpAgain();
  if (k == "stand") return;
  if (k == "walk") return walk(world.me, ...a.split(",").map(Number), true);
  if (k == "view") return admire(), found("panorama");
  if (k == "sky") return lookUp(a);
  if (k == "back") return comeBack();
  if (aloft()) {
    descend();
    if (k == "land") return;
  }
  if (k == "skates") {
    Object.assign(target, { d: Math.min(target.d, 21), p: 0.62 });
    return lace();
  }
  if (k == "shoes") {
    target.p = 0.88;
    return unlace();
  }
  if (k == "trick") return trick(a);
  if (k == "peche" || k == "bouteille") {
    if (skating()) unlace();
    if (world.me.bike) ride(false);
  }
  if (meetPond(k, a, () => getUp(world.me)) || meetBand(k)) return;
  if (meetWonder(k, a) || meetPlay(k, a, lookClose) || meetPark(k, ride)) return;
  if (k == "soft") {
    world.soft = true;
    return say(world.me, "🤫 Chut…");
  }
  if (k == "beast") return meetBeast(a, found);
  if (doCommons(k, a)) return;
  if (world.scene.t == "salle" && k != "pose" && k != "walk") {
    obey();
    if (meetRoom(k, a)) return;
  }
  // From room to room, through the doors.
  if (k == "musee") return walkThrough("vernissage");
  if (k == "salle") return walkThrough("vers:" + a);
  if (k == "vernissage") return travel({ t: "musee", i: world.founders.length ? -1 : HALLWAY });
  if (k == "vers") {
    const from = world.scene.i;
    return travel({ t: "musee", i: +a }, from < 0 ? undefined : +a > from ? [1, DOORS.before] : [DOORS.next, 1]);
  }
  if (k == "portail") return walkThrough("temple:" + a);
  if (k == "temple") return travel({ t: "musee", i: shellOf(+a) });
  if (k == "plans") return on.onOpen?.({ kind: "wing", wing: a, inside: true });
  if (k == "ville" && inShell() != null) return travel(...shellWayOut(inShell()));
  if (k == "ville" && inEmptyRoom() != null) return travel({ t: "musee", i: HALLWAY }, hallwayFrom(null, inEmptyRoom()));
  // Her wing: from room to room, and what is done there.
  if (k == "porte") return walkThrough("hers:" + a);
  if (k == "hers") return travel({ t: "musee", i: +a }, herEntry(+a, world.scene.t == "musee" ? world.scene.i : null));
  if (k == "pose") return takePose(a);
  if (k == "tableau") return on.onOpen?.({ kind: "picture", picture: a });
  // Shown large, and what is told of her.
  if (k == "medaillon") return showWoman(world.corridor.women[+a]), on.onOpen?.({ kind: "picture", picture: "dernier" });
  if (k == "grimoire") return on.onOpen?.({ kind: "grimoire" });
  if (k == "cercle") return on.onOpen?.({ kind: "circle" });
  if (k == "lumiere") return on.onOpen?.({ kind: "lay" });
  if (k == "lumieres") return on.onOpen?.({ kind: "lights" });
  if (k == "light") return on.onOpen?.({ kind: "light", light: a });
  if (k == "dehors") return walkThrough("ville");
  if (k == "ville" && isHers()) return travel(...herWayOut(world.scene.i));
  if (k == "chantier") return on.onOpen?.({ kind: "works" });
  if (k == "aile") return on.onOpen?.({ kind: "wing", wing: a });
  if (k == "founder") return on.onOpen?.({ kind: "founder", who: a });
  if (k == "work") return on.onOpen?.({ kind: "work", work: a });
  if (k == "hang") return on.onOpen?.({ kind: "hang", place: world.rooms[world.scene.i]?.place });
  if (k == "ecriteau") return on.onOpen?.({ kind: "hall", hall: a });
  // The halls are along their corridor, behind the founders' wing when there is one.
  if (k == "ville" && world.scene.t == "musee" && world.scene.i >= 0) return travel({ t: "musee", i: HALLWAY }, hallwayFrom(world.scene.i));
  if (k == "ville" && world.scene.t == "musee" && world.scene.i == HALLWAY && world.founders.length) return travel({ t: "musee", i: -1 }, FROM_ROOMS);
  if (k == "ville" && world.scene.t == "musee") return travel({ t: "agora" }, [Math.floor(MUSEUM_DOOR[0]), 1]);
  if (k == "ville" && world.scene.t == "bois") return travel({ t: "village" }, AT_GATE);
  if (k == "ville" && world.scene.t == "est") return travel({ t: "village" }, [world.bounds.x1 - 3, (world.roads.includes(eastWay) ? eastWay : WAYS[1]) + 1]);
  if (k == "ville" && world.scene.t == "sud") return travel({ t: "village" }, [WAYS[0] + 1, world.bounds.y1 - 3]);
  if (k == "boutique") return travel({ t: "salle", i: a });
  if (k == "ville" && world.scene.t == "salle") return travel({ t: "village" }, world.scene.i == "labo" ? LAB_DOOR : SHOPS[world.scene.i].at);
  if (k == "ville") return travel({ t: "village" }, world.scene.t == "agora" ? AGORA_DOOR : doorOf(world.scene.i));
  if (k == "go") return travel({ t: "agora" });
  // Touching a building doesn't open its door: one goes there.
  if (k == "agora") return walkTo("agora", null, false);
  if (k == "site") return on.onOpen?.({ kind: "site", site: a });
  if (k == "take") return on.onOpen?.({ kind: "raise", plot: +a });
  if (k == "enter") return travel({ t: "home", i: +a });
  if (k == "house" || k == "mail") return on.onOpen?.({ kind: "home", home: world.homes[+a].id });
  if (k == "note") return on.onOpen?.({ kind: "piece", piece: "liege", who: null, home: world.homes[+a].id });
  // What opens nothing is for my villager: they go and sit there, or see to it.
  if (k == "it" && [STAIRS, WELL].includes(home.items[+a]?.k)) return takeStairs(go);
  if (k == "it" && tendPlant(+a)) return;
  if (k == "farce" || (k == "it" && !PIECES[home.items[+a].k].use)) {
    const [j, n = 0] = a.split(":").map(Number),
      piece = home.items[j],
      how = anticsOf(piece)[n];
    obey();
    if (!busyWith(world.me, piece, how) && how?.seat) say(world.me, "Plus de place !");
    return;
  }
  if (k == "chaise") {
    ride(false);
    obey();
    if (!takeSeat(world.me, SEATS[+a])) say(world.me, "C'est pris !");
    return;
  }
  if (k == "banc") {
    ride(false);
    obey();
    if (!takeSeat(world.me, parkSeats()[+a])) say(world.me, "C'est pris !");
    return;
  }
  if (k == "debout") return leavePlay() || getUp(world.me);
  if (k == "it") return on.onOpen?.({ kind: "piece", piece: home.items[+a].k, who: home.items[+a].w ?? null, home: home.id });
  if (k == "dort")
    return on.onOpen?.({
      kind: "asleep",
      home: home.id,
      who: a.startsWith("kid:") ? null : a,
      kid: a.startsWith("kid:") ? home.kids[+a.slice(4)]?.id : null,
    });
  if (t == "z:affiche") return on.onOpen?.({ kind: "piece", piece: "liege", who: null, home: AGORA_BOARD });
  if (k == "mots" || k == "dates") return on.onOpen?.({ kind: "piece", piece: "liege", who: null, home: AGORA_BOARD, part: k });
  if (k == "z") return on.onOpen?.({ kind: "corner", corner: a });
  if (k == "chest") return on.onOpen?.({ kind: "chest" });
  if (k == "wave" || k == "who") return on.onOpen?.({ kind: "person", who: a, wave: k == "wave" });
  const friend = world.cast.find((q) => q.id == a);
  if (k == "pet" && friend) stroke(friend);
  if (k == "heel" && friend) tellDog(friend);
  if (k == "treat" && friend) treat(friend);
  if (k == "hello" && friend) hello(friend);
}

/** From one clearing of the Lost Woods to another, or in, or out: the time of a blink. `side`: the path I take. */
let crossing = false,
  released = true;
function cross(side) {
  if (crossing) return;
  const next = world.scene.t == "bois" ? leadsTo(world.scene, side) : { n: 0, dead: false, by: "e" },
    from = world.scene;
  crossing = true;
  // Into the woods or out of them, the leaves close; from one clearing to the next there is nothing to wait for.
  const far = !next || from.t != "bois";
  if (far) shutDoor(host, "leaves", next ? "Les Bois perdus" : "Le village", builtBehind);
  canvas.style.transition = still || far ? "" : "opacity 0.22s";
  if (!far) canvas.style.opacity = 0;
  setTimeout(
    () => {
      crossing = false;
      canvas.style.opacity = "";
      if (stopped || world.scene != from) return;
      const { me } = world;
      if (!next) {
        const had = armed();
        go({ t: "village" }, AT_GATE);
        me.a = Math.PI / 2;
        if (had) say(me, "🎒 L'épée est rangée", 2800);
        return;
      }
      const { n, dead, back } = next;
      go({ t: "bois", n, dead }, back ? CENTRE : undefined);
      if (!back) return walk(me, ...stepIn(next.by), true);
      // Far from the way out, and the arrow or the finger that led here has to be let go: it would lead straight out of the woods.
      stick = null;
      released = false;
      say(me, "🤔 Retour au début… je suis déjà passé par là.", 3600);
    },
    far ? 330 : still ? 0 : 230,
  );
}

/** One more for my album, if I haven't it yet. */
function found(k) {
  if (world.found.has(k)) return;
  world.found.add(k);
  on.onFind?.(k);
}
hearBand({ talk: (words) => on.onTalk?.(words) });
hearPond({ talk: (words) => on.onTalk?.(words), bottles: () => on.onOpen?.({ kind: "bottles" }), open: () => on.onBottle?.() });
hearProfessor({
  talk: (words) => on.onTalk?.(words),
  go: (scene) => go(scene),
  fit: () => fit(),
  // Where he stands, where I stand, what we look at.
  place(at) {
    // On the square, before the Agora: he in front of the thing, I a step behind.
    const out = {
      place: { x: 21, y: 24, d: 26, him: [20, 25], me: [21, 27] },
      affiche: { x: 24.4, y: 21.6, d: 15, him: [23, 23], me: [25, 23] },
      the: { x: 16.5, y: 23.5, d: 15, him: [17, 23], me: [19, 23] },
      bar: { x: 16.5, y: 26.5, d: 15, him: [17, 25], me: [19, 25] },
      atelier: { x: 16, y: 20.5, d: 15, him: [17, 20], me: [18, 21] },
    }[at];
    if (at == "parc") {
      const { x, y } = lotOf(world.park);
      return { p: 0.62, x: x + 8, y: y + 7.5, d: 21, him: [x + 9, y + 11], me: [x + 7, y + 12] };
    }
    if (out) return { p: 0.6, ...out };
    if (at == "musee") // On a phone, from under the great chandelier.
    return { x: MID, y: 3, d: isPhone() ? 11 : 17, p: 0.8, him: [11, 4], me: [14, 5] };
    if (at == "ailes") return { x: 3.5, y: MID, d: 18, him: [5, 11], me: [6, 14] };
    const [, , x, y] = CORNERS[at];
    return { x, y, d: 16, him: [Math.round(x) - 2, Math.round(y) + 1], me: [Math.round(x) + 1, Math.round(y) + 2] };
  },
});
hearWonders({ found, build: (step) => on.onBuild?.(step) });
hearWatering((home, plant) => on.onWater?.(home, plant));
hearScrubbing((home, tank) => on.onWater?.(home, tank));
hearRooms({ open: (what) => on.onOpen?.(what), talk: (words) => on.onTalk?.(words) });
lendRooms(busyWith);
hearCommons({ open: (what) => on.onOpen?.(what), garden: (bed, what) => on.onGarden?.(bed, what) });

// ───────── The loop ─────────

const keys = new Set();
/** A finger that slides leads my villager, from where it was laid: which way on the screen, and how far, 0 to 1. */
let stick = null;
const REACH = 58;
const ring = document.createElement("i");
ring.className = "vg-stick";
ring.append(document.createElement("i"));
/** A finger leads; a mouse has the arrows of the keyboard, and moves the view. */
const leads = (e) => e.pointerType != "mouse" && !world.edit && !popping && world.scene.t != "band" && !inTower() && !aloft() && !shaking() && !partying();
function lead(e) {
  let dx = e.clientX - stick.x,
    dy = e.clientY - stick.y;
  const l = Math.hypot(dx, dy) || 1;
  // Too far, the ring follows the finger: turning round is always a small move.
  if (l > REACH) {
    stick.x += dx * (1 - REACH / l);
    stick.y += dy * (1 - REACH / l);
    dx *= REACH / l;
    dy *= REACH / l;
  }
  const m = Math.min(1, l / REACH);
  Object.assign(stick, { kx: dx / Math.min(l, REACH), ky: -dy / Math.min(l, REACH), m: m < 0.16 ? 0 : 0.35 + 0.65 * m });
  const r = canvas.getBoundingClientRect();
  ring.style.transform = `translate(${stick.x - r.left}px,${stick.y - r.top}px)`;
  ring.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
}
function letLead() {
  stick = null;
  ring.remove();
}
/** What the arrows or the finger ask: right, up, and how fast. */
function asking() {
  if (stick) return stick.m ? [stick.kx, stick.ky, stick.m] : null;
  const kx = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0),
    ky = (keys.has("u") ? 1 : 0) - (keys.has("d") ? 1 : 0),
    l = Math.hypot(kx, ky);
  return l ? [kx / l, ky / l, 1] : null;
}
const v3 = new T.Vector3();
let last = 0;
let frames = 0;
let shadowsDue = true;
let turn = 0;
let nextLife = 0;
let near = null;
/** What can wait until I stand still, one step at a time. The other places are only built behind their door (door.js). */
let stirred = 0;
function getReady(t) {
  if (behindDoor() || popping || world.edit || pointers.size || t - stirred < 600) return;
  if (world.scene.t != "village") return;
  if (joinDue) return joinUp(6);
  if (litDue && t - stirred > 1500) {
    loose = true;
    return update(latest);
  }
}
/** The sun moves on; at dusk and at dawn, the lamps and the windows change. */
let sunDue = 0;
let latest = null;
let napping = null;
function daylightPasses(t) {
  if (t < sunDue) return;
  sunDue = t + 30_000;
  const before = airKey();
  world.sun = sunHeight(Date.now());
  // Some child goes to bed, gets up, or puts a costume on: like someone who comes or goes.
  const naps = JSON.stringify([world.homes.map((h) => h.kids.map(abed)), costumes()]);
  if (naps != napping) {
    napping = naps;
    if (latest) return update(latest);
  }
  if (airKey() != before) build();
  else light();
}

/** The reveal: when the houses started to pop up, and until when the camera takes its time. */
let popping = 0;
let slowUntil = 0;
let whenShown = null;

/** Which way the arrows go, seen from where the camera is. */
function wanted() {
  const q = asking();
  if (!q) return null;
  const [kx, ky] = q,
    s = Math.sin(view.a),
    c = Math.cos(view.a);
  return [kx * c - ky * s, -kx * s - ky * c];
}
/** The arrows move me: along the road in the band, anywhere elsewhere. True when I walk. */
function steer(dt) {
  const { me, scene, stage } = world;
  if (world.edit || takingSword() || suiting() || punished() || led() || repelled() || climbing() || inTower() || aboard()) return false;
  const asked = asking();
  if (!asked || !world.cast.includes(me)) return false;
  if (inLibrary()) {
    if (books.atOrgan()) return false;
    const [dx, dy] = wanted();
    turnTo(me, Math.atan2(dx, dy), dt);
    // Going sideways, the eye comes round behind me by itself.
    if (!looking() && asked[1] > -0.6) target.a -= asked[0] * asked[2] * dt * 0.0006;
    return books.stride(dx, dy, dt * asked[2] * 0.0052);
  }
  if (scene.t == "band") {
    const kx = Math.sign(asked[0]);
    if (!kx) return false;
    me.path = null;
    me.moved = true;
    me.x = clamp(me.x + kx * dt * 0.0055, 0.5, stage.w - 1.5);
    turnTo(me, (kx * Math.PI) / 2, dt);
    const v = bandWidth();
    if (v < stage.w - 4) target.x = clamp(me.x + 0.5, v / 2 - 4, stage.w - v / 2 + 4);
    return true;
  }
  if (gameOf(me) && leavePlay()) return false;
  me.path = null;
  const [dx, dy] = wanted(),
    v = dt * asked[2] * (world.soft ? 0.0025 : scene.t == "village" ? 0.0062 * speedOf(me) * (1 - world.mist * 0.5) : scene.t == "home" ? 0.0027 : 0.0044);
  if (me.job) getUp(me);
  me.byHand = true;
  const moved = push(me, dx * v, dy * v);
  turnTo(me, Math.atan2(dx, dy), dt);
  target.follow = true;
  // In the forest of the east, the view draws back by itself (easttower.js).
  const lim = scene.t == "village" ? 34 : scene.t == "est" ? 60 : 26;
  if (target.d > lim) target.d += (lim - target.d) * Math.min(1, dt * 0.004);
  return moved;
}

/** The houses come out of the ground one after the other, then the people. */
function pop(t) {
  let done = true;
  world.stage.G.forEach((g, i) => {
    const u = clamp((t - popping - (g == grounds[airKey()] ? 0 : 450 + i * 24)) / 680, 0, 1),
      w = u - 1;
    if (u < 1) done = false;
    g.scale.y = Math.max(0.01, 1 + 2.7 * w * w * w + 1.7 * w * w);
  });
  world.cast.forEach((q, i) => {
    const u = clamp((t - popping - 1900 - i * 120) / 450, 0, 1);
    if (u < 1) done = false;
    q.g.scale.setScalar(Math.max(0.01, 0.84 * (q.kid ? 0.74 : q.dog ? 0.7 : 1) * u));
  });
  if (done) popping = 0;
}

/** Every so often, one of the others goes for a stroll. */
function stroll(t) {
  if (t < nextLife || still || world.scene.t == "home" || world.scene.t == "agora" || world.scene.t == "musee" || world.scene.t == "bois" || world.scene.t == "salle" || isAway()) return;
  nextLife = t + 2600;
  const those = world.cast.filter((q) => q != world.me && !isLed(q) && !q.dog && !q.npc && !q.off && !q.job && !(q.tag > t));
  const q = those[turn++ % those.length];
  if (!q) return;
  // One arrives, and stays there a moment.
  if (q.path) return void (q.stay = 0);
  q.stay ||= t + 4000 + Math.random() * (q.kid ? 7000 : 5000);
  if (t < q.stay) return;
  q.stay = 0;
  if (world.scene.t == "band") return walk(q, clamp(q.hx + ((Math.random() * 3 - 1) | 0), 1, world.stage.w - 2), Math.random() < 0.5 ? 9 : 10);
  if (q.kid) {
    // Old enough to go about alone: off to the park, more often than not.
    if (Math.random() < 0.7 && goPlay(q)) return;
    const [x, y] = world.lots[q.home];
    return walk(q, x + 2 + ((Math.random() * (PLOT - 4)) | 0), y + 2 + ((Math.random() * (PLOT - 4)) | 0));
  }
  walk(
    q,
    ...pick([
      [12, 4],
      [4, 12],
      [30, 12],
      [12, 22],
      [30, 24],
      [21, 29],
      [36, 30],
      [30, 36],
      [12, 38],
      [21, 12],
    ]),
  );
}

/** The chest at my door: a little hop now and then; its lid, once it is being opened, and what flies out of it. */
let unlocking = 0;
let sparks = null;
function chestLife(t) {
  const { chest } = world.stage;
  if (!chest) return;
  const { lid, glow } = chest.userData;
  if (!world.unlocked) {
    const u = (t % 3600) / 520;
    const hop = still || u > 1 ? 0 : Math.sin(u * Math.PI);
    chest.position.y = chest.userData.z + hop * 0.16;
    chest.rotation.z = u > 1 || still ? 0 : Math.sin(u * Math.PI * 3) * 0.06;
    return;
  }
  const u = still ? 1 : clamp((t - unlocking - 350) / 700, 0, 1),
    w = u - 1;
  chest.position.y = chest.userData.z;
  chest.rotation.z = t - unlocking < 350 && !still ? Math.sin(t * 0.06) * 0.04 : 0;
  lid.rotation.x = -1.75 * (1 + 2.7 * w * w * w + 1.7 * w * w);
  glow.scale.setScalar(1 + u * 0.6);
  if (!sparks) return;
  const s = (t - unlocking - 420) / 1000,
    p = sparks.geometry.attributes.position,
    z = sparks.geometry.attributes.s;
  sparks.userData.v.forEach(([x, y, up, size], i) => {
    p.setXYZ(i, chest.position.x + x * Math.max(0, s), 0.7 + up * Math.max(0, s) - 2.6 * Math.max(0, s) ** 2, chest.position.z + y * Math.max(0, s));
    z.setX(i, s < 0 ? 0 : size * clamp(2 - s, 0, 1));
  });
  p.needsUpdate = z.needsUpdate = true;
  if (s > 2) sparks = gone(sparks);
}
/** The plots I may choose from; none: I have chosen, or it will be for another day. */
export function offer(list) {
  if (JSON.stringify(list) == JSON.stringify(world.offer)) return;
  world.offer = list;
  layOut();
  if (world.scene.t == "village") build();
  else if (list.length) go({ t: "village" });
  if (list.length) fit();
}
/** That plot, from a little way off. */
export function showPlot(plot) {
  if (world.scene.t != "village") go({ t: "village" });
  const { x, y } = lotOf(plot);
  lookAt(x + PLOT / 2, y + PLOT / 2, isPhone() ? 40 : 30);
  target.p = 0.5;
}
/** My house appears: { plot, t0, show, up }. */
let magic = null;
const GATHER = 2300;
export function conjure(plot, show) {
  offer([plot]);
  showPlot(plot);
  if (still) return Promise.resolve(show());
  return new Promise((done) => (magic = { plot, t0: now(), next: 0, show, done, up: null }));
}
const GOLD_DUST = ["#fff3c0", "#ffe26a", "#39ffb0", "#8ec5ff", "#ff9fd8"];
function castSpell(t) {
  if (!magic) return;
  const s = t - magic.t0,
    { x: ox, y: oy } = lotOf(magic.plot),
    [x, y] = [ox + PLOT / 2, oy + PLOT / 2];
  if (!magic.up) {
    // Round and round, closer and higher each time.
    if (t > magic.next && s < GATHER) {
      magic.next = t + 70;
      const u = s / GATHER;
      for (const k of [0, 2.094, 4.189]) {
        const a = k + u * 9,
          r = 7 * (1 - u) + 0.6;
        burst(t, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.2 + u * u * 5, { n: 5, colors: GOLD_DUST, from: 0.05, wide: 0.35, up: 0.7, fall: 0.6, life: 1.1, size: 0.24 });
      }
    }
    if (s < GATHER) return;
    magic.show();
    magic.up = -1;
    return;
  }
  if (magic.up == -1) {
    // The page has answered: the house is there, still flat.
    if (!world.homes.some((h) => h.plot == magic.plot)) return void (s > GATHER + 6000 && endSpell());
    magic.G = world.stage.G.filter((g) => !Object.values(grounds).includes(g) && !g.userData.tall && g.position.x >= ox - 0.5 && g.position.x < ox + PLOT && g.position.z >= oy - 0.5 && g.position.z < oy + PLOT);
    magic.up = t;
    burst(t, x, y, 1, { n: 130, colors: GOLD_DUST, from: 1, wide: 4.6, up: 8, fall: 4.4, life: 2.8, size: 0.3 });
    burst(t, x, y, 0.3, { n: 60, colors: ["#ffffff", "#fff3c0"], from: 2.4, wide: 6, up: 1.2, fall: 1.4, life: 1.6, size: 0.42 });
  }
  let done = true;
  magic.G.forEach((g, n) => {
    const u = clamp((t - magic.up - (g.userData.t?.startsWith("house:") ? 0 : 420 + n * 55)) / 900, 0, 1),
      w = u - 1;
    if (u < 1) done = false;
    g.scale.y = Math.max(0.01, 1 + 3.4 * w * w * w + 2.4 * w * w);
  });
  shadowsDue = true;
  if (done) endSpell();
}
function endSpell() {
  magic?.G?.forEach((g) => (g.scale.y = 1));
  magic?.done();
  magic = null;
}
/** In front of my chest, close. */
export function showChest() {
  if (world.scene.t != "village") go({ t: "village" });
  const i = mine();
  if (i < 0) return;
  const [x, y] = chestSpot(world.homes[i], world.gates[i]);
  lookAt(world.lots[i][0] + x + 0.5, world.lots[i][1] + y + 0.5, 13);
  target.p = 0.5;
}
/** Its lid opens; it stays open until `closeChest`. */
export function openChest() {
  world.unlocked = true;
  unlocking = now();
  shadowsDue = true;
  sparks = gone(sparks);
  if (still) return;
  sparks = dots(46, PUFF, (i) => [0, 0, 0, 0, ["#39ffb0", "#ffe26a", "#ff5fbd", "#8ec5ff", "#ffffff"][i % 5]]);
  sparks.userData.v = Array.from({ length: 46 }, () => {
    const a = Math.random() * 6.283,
      r = 0.4 + Math.random() * 1.5;
    return [Math.cos(a) * r, Math.sin(a) * r, 2.6 + Math.random() * 2.2, 0.1 + Math.random() * 0.12];
  });
}
export function closeChest() {
  if (!world.unlocked) return;
  world.unlocked = false;
  sparks = gone(sparks);
  if (!stopped && world.scene.t == "village") build();
}

function drift(t) {
  if (!still) {
    MAT.tw.color.setScalar(0.62 + 0.38 * Math.sin(t * 0.0026));
    MAT.tw2.color.setScalar(0.62 + 0.38 * Math.sin(t * 0.0026 + 2.4));
  }
  if (smoke) {
    const a = smoke.geometry.attributes.position,
      z = smoke.geometry.attributes.s;
    world.stage.smoke.forEach(([x, y, h], i) => {
      for (let j = 0; j < 6; j++) {
        const u = ((still ? 0 : t) * 0.00016 + j / 6 + i * 0.13) % 1,
          n = i * 6 + j;
        a.setXYZ(n, x + u * u * 1.3 + Math.sin(u * 7 + i) * 0.1, h + u * 2.4, y - u * 0.5);
        z.setX(n, (0.2 + u * 0.9) * (1 - u * 0.55));
      }
    });
    a.needsUpdate = z.needsUpdate = true;
  }
  if (flakes) {
    const a = flakes.geometry.attributes.position,
      q = Math.min(60, view.d * 1.1),
      wrap = (v, o) => (((v % q) + q) % q) - q / 2 + o;
    flakes.userData.r.forEach((r, i) => {
      const x = r[0] * q + Math.sin(t * 0.0006 * r[3] + i) * 0.8 + t * 0.0004,
        z = (1 - ((t * 0.00006 * r[3] * (22 / q) * 2.2 + r[1]) % 1)) * q * 0.62;
      a.setXYZ(i, wrap(x - view.x, view.x), z, wrap(r[2] * q - view.y, view.y));
    });
    a.needsUpdate = true;
  }
}

/** How high I am taken: up in the hut, along the wire (playthings.js). */
let high = 0;
function aim(t, dt) {
  if (target.follow) {
    const [mx, my, mz] = seenAt(world.me);
    target.x = mx;
    target.y = my;
    high += (mz - high) * Math.min(1, dt * 0.004);
    // Along a corridor, never half a view of nothing beyond its ends.
    const { along, w } = world.stage,
      rim = along ? Math.min(w / 2, along[+isPhone()] * (isPhone() ? 0.1 : 0.3)) : 0;
    if (along) target.x = clamp(target.x, rim, w - rim);
  }
  const e = still ? 1 : 1 - Math.exp(-dt * (t < slowUntil ? 0.0012 : looking() ? 0.018 : 0.0065)),
    [ox, oy] = shift();
  if (inLibrary()) return books.libraryLife(t, dt, e);
  const rising = arrive();
  for (const k of ["x", "y", "d", "a", "p", "u"]) if (rising == null) view[k] += (target[k] - view[k]) * e;
    else view[k] = THRESHOLD[k] + (target[k] - THRESHOLD[k]) * rising;
  view.ox += (ox - view.ox) * e;
  view.oy += (oy - view.oy) * e;
  const scene = world.scene.t,
    cp = Math.cos(view.p),
    up = lookHeight() + view.u + high + (scene == "village" ? rise(view.x, view.y) : 0);
  lens.position.set(view.x + Math.sin(view.a) * cp * view.d, up + Math.sin(view.p) * view.d, view.y + Math.cos(view.a) * cp * view.d);
  lens.lookAt(view.x, up, view.y);
  lens.setViewOffset(world.width, world.height, view.ox, view.oy, world.width, world.height);
  lens.updateMatrixWorld();
  // A wall seen from behind lets one look inside.
  const { walls } = world.stage;
  for (const o of walls ?? []) {
    const seen = (lens.position.x - o.x) * o.n[0] + (lens.position.z - o.y) * o.n[1] > 0;
    if (o.parts[0].visible != seen) for (const g of o.parts) g.visible = seen;
  }
  walls?.round?.userData.only(walls.map((o) => o.parts[0].visible));
  uB.value.set(view.d + 2, scene == "village" ? 0.0058 : 0);
  sky.position.set(view.x, -6, view.y);
  const [a, b] = scene == "band" ? [16, 95] : scene == "village" ? [45, 150] : [40, 110];
  space.fog.near = view.d + a * 0.75;
  space.fog.far = view.d + b;
  if (scene == "village") thicken(space.fog, view.d);
  if (scene == "train") thickAir(space.fog, view.d);
  uS.value = (world.height * renderer.getPixelRatio()) / 2 / Math.tan((lens.fov * Math.PI) / 360);
}

/** Coming into the Agora, one first looks up: from the threshold to the vault, then the whole hall. */
const THRESHOLD = { x: MID, y: 18, d: 13.5, a: 0, p: 0.02, u: 5.4 };
let arrival = 0;
function arrive() {
  if (!arrival) return null;
  const k = (now() - arrival) / 3600;
  if (k < 1 && world.scene.t == "agora") return clamp((k - 0.3) / 0.7, 0, 1) ** 2 * (3 - 2 * clamp((k - 0.3) / 0.7, 0, 1));
  arrival = 0;
  labels.classList.remove("vg-arriving");
  return null;
}
/** Puts something of the page over a point of the space. */
function pin(el, x, y, z, more = "") {
  project(v3.set(x, z, y));
  const X = ((v3.x + 1) * world.width) / 2,
    Y = ((1 - v3.y) * world.height) / 2,
    off = v3.z > 1 || X < -90 || Y < -40 || X > world.width + 90 || Y > world.height + 40;
  el.style.visibility = off ? "hidden" : "";
  if (!off) el.style.transform = `translate(-50%,-50%) translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)${more}`;
}
/** The page's own bubble, beside what is chosen while decorating. */
let bubble = null;
export const hang = (el) => (bubble = el);
/** Under the bar at the top of the page. */
const TOP = 62;
function pinBubble() {
  if (!bubble) return;
  const at = loose ? null : crown();
  bubble.style.visibility = at ? "" : "hidden";
  if (!at) return;
  const down = (z) => ((1 - project(v3.set(at[0], z, at[1])).y) * world.height) / 2,
    low = down(0),
    high = down(at[2]),
    x = ((v3.x + 1) * world.width) / 2,
    [w, h] = [bubble.offsetWidth, bubble.offsetHeight],
    floor = world.height - 2 * world.inset[1] - 8,
    // Above it; no room there: below.
    y = high - 12 - h >= TOP ? high - 12 : low + 26 + h;
  bubble.style.transform = `translate(${clamp(x - w / 2, 8, Math.max(8, world.width - w - 8)).toFixed(1)}px,${(clamp(y, TOP + h, Math.max(TOP + h, floor)) - h).toFixed(1)}px)`;
}
/** The way out stays in sight: at the edge of the picture, on its side, when its door isn't on screen. */
function pinOut(el, x, y, z) {
  project(v3.set(x, z, y));
  const behind = v3.z > 1 ? -1 : 1,
    X = ((v3.x * behind + 1) * world.width) / 2,
    Y = ((1 - v3.y * behind) * world.height) / 2,
    side = el.offsetWidth / 2 + 10;
  el.style.transform = `translate(-50%,-50%) translate(${clamp(X, side, Math.max(side, world.width - side)).toFixed(1)}px,${clamp(Y, TOP + 26, Math.max(TOP + 26, world.height - 118)).toFixed(1)}px)`;
}
function pinAll() {
  pinBubble();
  signs.forEach((l) => (l.out ? pinOut : pin)(l.e, l.x, l.y, l.z));
  const { t } = world.scene,
    f = t == "village" ? 0.84 : 1,
    // In the Agora one comes to see who is there: always named.
    far = t != "band" && t != "agora" && view.d > (t == "village" || t == "est" ? 62 : 46);
  world.cast.forEach((q, n) => {
    // Side by side, one name goes under the other.
    const under = t == "agora" && world.cast.slice(0, n).some((z) => Math.abs(z.x - q.x) + Math.abs(z.y - q.y) < 2.5);
    const [x, y, up] = seenAt(q);
    pin(q.e, x, y, (q.base || 0) + up - 0.05, ` translateY(${under ? 32 : 9}px)`);
    q.e.style.opacity = (far && q != world.me) || q.g?.visible === false ? 0 : 1;
    pin(q.b, x, y, (q.base || 0) + up + (q.up || 0) + (q.dog ? 1.2 : world.voices[q.id] ? 2.15 : 2) * f, world.voices[q.id] ? " translateY(calc(-50% - 8px))" : " translateY(-16px)");
  });
  pinCry(pin);
}

/** Anyone on stage but me. */
const isOther = (q) => q != world.me && !q.off;
/** The villager, child or dog under the finger, name included: they are small, so a little beside will do. */
function personAt(X, Y) {
  const r = canvas.getBoundingClientRect(),
    at = (q, z) => {
      const [x, y, high] = seenAt(q);
      project(v3.set(x, z + (q.base || 0) + high, y));
      return [((v3.x + 1) * r.width) / 2 + r.left, ((1 - v3.y) * r.height) / 2 + r.top];
    };
  let best = null,
    least = 1e9;
  for (const q of world.cast) {
    if (!isOther(q)) continue;
    const [x, feet] = at(q, 0),
      [, head] = at(q, (world.scene.t == "village" ? 1.4 : 1.7) * (q.dog ? 0.65 : q.kid ? 0.75 : 1)),
      off = Math.abs(X - x);
    if (off > Math.max(20, (feet - head) * 0.35) || Y < head - 4 || Y > feet + 22 || off >= least) continue;
    best = q;
    least = off;
  }
  return best;
}
/** I say hello: beside them if they are here, from where I stand otherwise. */
export const waveAt = (id) => waveTo(world.cast.find((z) => z.id == id) ?? null);
/** Someone says hello to me: their villager waves, if it is on stage. */
export function wavedBy(id) {
  const q = world.cast.find((z) => z.id == id);
  if (!q) return;
  if (!q.job?.on && !q.path) q.a = Math.atan2(world.me.x - q.x, world.me.y - q.y);
  hail(q);
}

/** Which way each door is walked through, in cells. */
const TOWARDS = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
/** Through a door on foot: the way out, by being led there or by walking into it; the others, by walking into them. */
function doorway() {
  const { me, scene, stage } = world;
  if (!(stage.exit || stage.doors?.length) || world.edit || popping || leftAlone(now())) return;
  const out = stage.exit && { x: stage.exit[0], y: stage.exit[1], side: stage.side ?? "s", t: "ville", wide: scene.t == "agora" ? 1.7 : 1.1 };
  if (out && Math.hypot(me.x - out.x, me.y - out.y) > 1.6) cameIn = scene;
  const asked = now() - since > 900 && asking() ? wanted() : null;
  for (const o of [...(out ? [out] : []), ...(stage.doors ?? [])]) {
    const [u, v] = typeof o.side == "string" ? TOWARDS[o.side] : o.side,
      [dx, dy] = [me.x - o.x, me.y - o.y];
    // As wide as the door itself.
    if (dx * u + dy * v < -0.7 || Math.abs(dx * v - dy * u) > (o.wide ?? 0.9)) continue;
    // Just in, one stays, unless one turns back on purpose.
    if ((o == out && cameIn == scene) || (asked && asked[0] * u + asked[1] * v > 0.7)) return touch(o.t);
  }
}
let cameIn = null,
  since = 0;

/** The dog that was just touched: what can be done with it, even from afar. */
let called = null;
const onStage = (q) => world.cast.includes(q);
/** Among the books: its doors, its organ, what one sees between two shelves. */
function meetLibrary(k, a) {
  if (k == "who") return on.onOpen?.({ kind: "person", who: a });
  if (k == "orgue") {
    books.sitAtOrgan();
    keys.clear();
    return on.onOrgan?.(true);
  }
  if (k == "debout") {
    books.leaveOrgan();
    return on.onOrgan?.(false);
  }
  if (k == "vertige") return books.fly();
  if (k == "dedale") return travel({ t: "livres", maze: true });
  if (k == "rayons") return travel({ t: "livres", by: "dedale" });
  if (k == "entre") return on.onOpen?.({ kind: "between", view: +a });
  if (k == "ville" || k == "dehors") return travel(...libraryWayOut());
}
/** In front of its door, on the side of the Agora. */
function libraryWayOut() {
  const { x, y, a } = WALLS[wings().find((w) => w.books)?.side ?? "nw"];
  return [{ t: "agora" }, [Math.floor(x + Math.sin(a) * 2.6), Math.floor(y + Math.cos(a) * 2.6)]];
}
/** A neighbour tells what they are doing, a child is greeted, a dog waits for what I choose. */
function touchPerson(q) {
  if (q.npc) return;
  if (q.kid) return hello(q);
  if (!q.dog) return touch("who:" + q.id);
  wait(q);
  called = { q, till: now() + 7000 };
  lookAround();
}

/** From the little planet back to where I stand. */
function descend() {
  slowUntil = now() + 1800;
  land();
}

/** What there is to do where I stand. */
function lookAround() {
  let best = null,
    least = 9;
  if (inLibrary()) {
    const those = books.atOrgan() ? [{ t: "debout", n: "Me lever" }] : books.choices(),
      n = those.map((c) => c.n).join();
    if ((near?.n ?? "") == n) return;
    near = those.length ? { t: those[0].t, n } : null;
    // At the organ, one gets up from its own panel.
    return on.onNear?.(those.length && !books.atOrgan() ? those : null);
  }
  if (aloft() && !popping) {
    if (near?.t == "land") return;
    near = { t: "land", n: "Redescendre" };
    lightUp();
    return on.onNear?.([near]);
  }
  const { me, scene, stage } = world;
  if (inPose()) {
    if (near?.t == "stand") return;
    near = { t: "stand", n: "Me lever" };
    lightUp();
    return on.onNear?.([near]);
  }
  const games = scene.t == "village" && playChoices();
  if (games) {
    const n = "jeu" + gameOf(me) + games.length;
    if (near?.n == n) return;
    near = games.length ? { t: games[0].t, n } : { t: "", n };
    lightUp();
    return on.onNear?.(games.length ? games : null);
  }
  const line = scene.t == "village" && pondChoices();
  if (line) {
    const n = "ligne" + line.map((c) => c.n);
    if (near?.n == n) return;
    near = { t: line[0]?.t ?? "", n };
    lightUp();
    return on.onNear?.(line.length ? line : null);
  }
  if (scene.t == "village" && me.job?.on) {
    if (near?.n == "terrasse") return;
    near = { t: "debout", n: "terrasse" };
    lightUp();
    return on.onNear?.([{ t: "debout", n: "Me lever" }]);
  }
  // At a table of the tea room or of the bar: the game that is on it, or up again.
  if (scene.t == "salle" && me.job?.on && me.job.how.stay) {
    const far = (a) => Math.hypot(a.x - me.x, a.y - me.y),
      game = stage.acts.filter((a) => a.t.startsWith("chose:") && far(a) < 1.9).sort((a, b) => far(a) - far(b))[0],
      n = "assis" + (game?.t ?? "");
    if (near?.n == n) return;
    near = { t: "debout", n };
    lightUp();
    return on.onNear?.([...(game ? [{ t: game.t, n: game.n }] : []), { t: "debout", n: "Me lever" }]);
  }
  // Lying in someone's bed, in the bath…: up again, or something else to do there.
  if (scene.t == "home" && me.job?.on && me.job.how.stay && !world.edit) {
    const { o, how } = me.job,
      j = homeHere().items.indexOf(o),
      n = "Me lever" + j + how.n;
    if (near?.n == n) return;
    near = { t: "debout", n };
    lightUp();
    return on.onNear?.([...(j < 0 ? [] : anticsOf(o).flatMap((w, i) => (w == how ? [] : [{ t: `farce:${j}:${i}`, n: w.n }]))), { t: "debout", n: "Me lever" }]);
  }
  if (!world.edit && !popping && (scene.t != "band" || me.moved))
    for (const a of stage.acts) {
      const d = Math.hypot(a.x - me.x, a.y - me.y) + (a.k || 0);
      if (d < (a.rd || 1.5) && d < least) {
        best = a;
        least = d;
      }
    }
  // Beside someone, one says hello.
  const place = best;
  if (!world.edit && !popping && scene.t != "band")
    for (const q of world.cast) {
      // My dog at my heels is always there: one touches it to stroke it.
      if (!isOther(q) || (q.heels && masterOf(q) == me)) continue;
      const d = Math.hypot(q.x - me.x, q.y - me.y);
      if (d >= 1.7 || d - 1 >= least) continue;
      least = d - 1;
      best = meet(q);
      // An animal lies where it likes, on the bed too: what the place offers stays within reach.
      if (q.dog && place && scene.t != "village") best = { t: best.t, n: best.n + place.n, all: [...best.all, ...(place.all ?? [{ t: place.t, n: place.n }])] };
    }
  if (!world.edit && !popping && scene.t == "village") {
    const wild = beastNear();
    if (wild && (!best || wild.d < 2)) best = wild;
    const shared = commonsNear();
    if (shared && (!best || shared.d < least)) best = shared;
    const park = parkNear();
    if (park && (!best || park.d < (shared == best ? shared.d : least))) best = park;
    const pond = pondNear();
    if (pond && (!best || pond.d < least)) best = pond;
    const show = bandNear();
    if (show) best = best && !best.t.startsWith("walk") ? { t: show[0].t, n: best.n + show.map((c) => c.n), all: [...show, ...(best.all ?? [{ t: best.t, n: best.n }])] } : { t: show[0].t, n: show.map((c) => c.n) + "", all: show };
    const train = trainNear();
    if (train) best = best && best.t != train.t && !best.t.startsWith("walk") ? { t: train.t, n: train.n + best.n, all: [{ t: train.t, n: train.n }, ...(best.all ?? [{ t: best.t, n: best.n }])] } : train;
  }
  if (!world.edit && !popping) best = wonderNear() ?? best;
  if (!best && called?.till > now() && onStage(called.q)) best = meet(called.q);
  // On the ice there are only figures; beside it, skates come first.
  const ice = popping ? null : iceNear();
  if (ice) best = { t: ice[0].t, n: ice[0].n + (skating() ? "" : (best?.n ?? best?.t)), all: skating() || !best ? ice : [...ice, ...(best.all ?? [{ t: best.t, n: best.n }])] };
  // The sky is for wherever one stands: beside the rest, never instead of it.
  const up = popping ? null : (lookBack() ?? (skating() ? null : skyNear()));
  if (up) best = best ? { t: best.t, n: best.n + up.n, all: [...(best.all ?? [{ t: best.t, n: best.n }]), up] } : up;
  // With the sword in hand, it is always there to be used.
  if (armed() && !popping) best = best ? { t: best.t, n: best.n + "⚔", all: [...(best.all ?? [{ t: best.t, n: best.n }]), { t: "coup", n: "Donner un coup d'épée" }] } : { t: "coup", n: "Donner un coup d'épée" };
  if (takingSword() || suiting() || punished() || led() || repelled() || climbing() || aboard()) best = null;
  best = armourChoice(best);
  if (best == near || (best && near && best.t == near.t && best.n == near.n)) return;
  near = best;
  lightUp();
  on.onNear?.(best ? (best.all ?? [{ t: best.t, n: best.n }]) : null);
}

let wasDark = false;
function frame() {
  if (stopped) return;
  requestAnimationFrame(frame);
  if (document.hidden || hidden) return;
  if (behindDoor() && !programsReady()) return void builtBehind();
  const t = now();
  const gap = t - lastGap;
  judge(t);
  if (t - last < beatOf()) return;
  const dt = Math.min(pace.level == 4 ? 160 : 60, t - last);
  // With no graphics card the pictures are far apart: on my way somewhere, I still get there in the time it takes.
  const mine_dt = SOFT ? Math.min(480, t - last) : dt;
  last = t;
  frames++;
  if (popping) shadowsDue = true;
  const dancing = shakeLife(t, { sun, daylight, lamps, sky: sky.material.color });
  if (wingLife(t, behindDoor()) && behindDoor()) builtBehind();
  auraLife(t);
  gazes(dt);
  const fete = partyLife(t, dt, { sun, daylight, lamps, sky: sky.material.color });
  // The night club closes: its lamps back on.
  if (wasDark && !clubbing()) {
    light();
    sky.material.color.setScalar(1);
  }
  wasDark = clubbing();
  const iced = !dancing && !fete && skateLife(t, dt, wanted());
  if (inPose() && asking()) getUpAgain();
  const seated = herLife(t, dt);
  gazeUp();
  const byHand = !dancing && !fete && !iced && steer(dt);
  for (const q of [...world.cast]) {
    // The dancer first, then all of them: they only listen to the music.
    if (fete || (dancing && (q == world.me || dancing == 2 || !q.g?.visible))) continue;
    // In the little train: train.js sees to them.
    if (q.aboard != null) continue;
    const sits = seated && q == world.me;
    const theirs = isLed(q);
    const walking = theirs ? shadow(q, dt) : !sits && (follow(q, q == world.me ? mine_dt : dt) || (q == world.me && byHand));
    if (walking && q == world.me) stirred = t;
    const led = !theirs && q.tag > t;
    if (led && !walking && !(q.joy > t) && !(q.dance > t)) tagAlong(q, dt);
    if (q.dog) heel(q, masterOf(q), t, dt);
    else fold(q);
    const skates = theirs && q.gear == "patins" && !q.job;
    if (skates) skatesToo(q, t, dt);
    stand(q);
    if (sits) gestures(q, false, t);
    else if (q == world.me && iced) gestures(q, false, t);
    else if (q.dog) dogLife(q, walking, t, still ? 0 : 1, dt);
    else if (theirs) {
      if (q.job?.on && !walking && !(q.dance > t)) pose(q, t, dt, still ? 0 : 1);
      else if (!skates) animate(q, walking, t, still ? 0 : 1, dt);
      gestures(q, walking && !skates, t);
      if (world.scene.t == "bois") swordArm(q, walking, t, dt);
      if (!walking) face(q, dt);
    }
    else {
      const { t: scene } = world.scene;
      const lives = scene == "home" || (scene == "agora" && q != world.me && !q.npc) || (scene == "salle" && q != world.me) || ((scene == "village" || scene == "salle") && q.job?.how);
      if (lives && !led) liveAtHome(q, walking, t, dt, scene != "village" && (q != world.me || (scene == "salle" ? !!q.job?.on && !q.job.how.stay : leftAlone(t))));
      if ((lives || scene == "livres") && q.job?.on && !walking && !(q.dance > t)) pose(q, t, dt, still ? 0 : 1);
      else animate(q, walking, t, still ? 0 : 1, dt);
      gestures(q, walking, t);
      if (q.kid) pretend(q, t);
      if (scene == "bois" && q == world.me) swordArm(q, walking, t, dt);
      if (scene == "band" && !walking) turnTo(q, 0, dt * 0.5);
      // Through the door, and gone.
      if (q.off && !walking) {
        leaveStage(q);
        world.cast = world.cast.filter((z) => z != q);
        continue;
      }
    }
    if (q.sayT && q.sayT < t) {
      q.sayT = 0;
      q.b.hidden = true;
    }
  }
  const mine_ = mySpot(t);
  if (mine_) on.onSpot?.(mine_);
  daylightPasses(t);
  getReady(t);
  wildLife(t, dt);
  catsLife(t);
  commonsLife(t, dt);
  parkLife(t);
  pondLife(t);
  concertLife(t);
  newsLife(t);
  playLife(t, dt);
  roomLife(t);
  flying(t);
  if (popping) pop(t);
  castSpell(t);
  if (!holding() && !loose && slide(dt)) shadowsDue = true;
  if (settle(t, pointers.size)) slowUntil = t + 2200;
  revealLife(dt);
  // New Year: the ball turns, and its spots with it. At midnight there is another one, larger still (party.js).
  const { ball } = world.stage;
  if (ball) {
    ball.visible = !partying();
    if (!still) ball.rotation.y += dt * 0.00025;
  }
  trainLife(t, dt, { daylight, sun, lamps, sky: sky.material.color });
  aim(t, dt);
  drift(t);
  chestLife(t);
  blowDust(t);
  skyLife(t);
  const round = planetLife(t, sky, renderer.getPixelRatio());
  if (flakes) flakes.visible = round < 0.05;
  labels.style.opacity = round ? clamp(1 - round * 12, 0, 1) : "";
  wateringLife(t);
  tanksLife(t, dt);
  woodsLife(t);
  mistLife(dt, (words) => {
    // What led me there has to be let go: I would walk straight into the woods.
    stick = null;
    released = false;
    say(world.me, words, 4200);
  });
  armourLife(t, dt, !!world.me?.path || byHand);
  southLife(t, dt, !!world.me?.path || byHand);
  professorLife();
  fightLife(t, dt, labels);
  if (justTaken()) found(SWORD);
  if (wondersLife(t, dt)) shadowsDue = true;
  // People carry their own soft shadow: the real ones are only drawn again when a house moves or grows.
  if (shadowsDue && frames % 3 == 0) {
    renderer.shadowMap.needsUpdate = true;
    shadowsDue = !!popping;
  }
  farLife();
  const all = unseen ? everything() : [];
  unseen = false;
  paintLamps(lamps);
  const shadowed = renderer.shadowMap.needsUpdate || all.length;
  // Each thing is placed once: the shadows on the ground need it before the picture does.
  space.updateMatrixWorld();
  layShadows();
  renderer.render(space, lens);
  // What this picture cost, for the budget of each place (e2e/village.spec.ts); not when shadows were drawn with it, nor before all is joined.
  const { calls, triangles } = renderer.info.render;
  if (!shadowed && !joinDue) canvas.cost = { place: sceneName(), strokes: calls, triangles };
  for (const o of all) o.frustumCulled = true;
  if (behindDoor()) settlePace(700);
  if (doorLife(gap, SOFT) && onOpening) {
    const f = onOpening;
    onOpening = null;
    f();
  }
  pinAll();
  if (whenShown) {
    const f = whenShown;
    whenShown = null;
    f();
  }
  if (fete && near) {
    near = null;
    on.onNear?.(null);
  }
  if (frames % 6 == 0 && !dancing && !fete && (aboard() || inLibrary())) {
    lookAround();
    lendMouse();
  }
  else if (frames % 6 == 0 && !dancing && !fete) {
    outOrIn();
    lookAround();
    doorway();
    lendMouse();
    throughDoor();
    if (!led() && !world.edit && !popping && !partying() && !SITES.sud.open && metAtGate()) callProfessor();
    const end = atEnd();
    if (end) cross(end);
  }
  if (!dancing && !partying()) stroll(t);
}

// ───────── Mouse, fingers, keyboard ─────────

const pointers = new Map();
const caster = new T.Raycaster();
const V2 = new T.Vector2();
let grip = null;

const ray = (X, V) => {
  const r = canvas.getBoundingClientRect();
  V2.set(((X - r.left) / r.width) * 2 - 1, 1 - ((V - r.top) / r.height) * 2);
  const tx = V2.x,
    ty = V2.y;
  caster.setFromCamera(V2, lens);
  if (uB.value.y)
    for (let i = 0; i < 6; i++) {
      const o = caster.ray.origin,
        d = caster.ray.direction,
        k = -(o.y - 0.1) / d.y;
      if (!(k > 0) || k > 220) break;
      project(v3.copy(d).multiplyScalar(k).add(o));
      V2.x += tx - v3.x;
      V2.y += ty - v3.y;
      caster.setFromCamera(V2, lens);
    }
};
/** The point of the ground under the finger. */
const groundAt = (X, Y) => {
  ray(X, Y);
  const o = caster.ray.origin,
    d = caster.ray.direction;
  let t = -(o.y - 0.1) / d.y;
  if (!(t > 0)) return null;
  // On the hill, the ground comes to meet the finger.
  if (world.scene.t == "village") for (let i = 0; i < 12; i++) t += (-(o.y - 0.1 - rise(o.x + d.x * t, o.z + d.z * t)) / d.y - t) * 0.7;
  return [o.x + d.x * t, o.z + d.z * t];
};
const hit = (X, V) => {
  ray(X, V);
  const o = caster
    .intersectObjects(
      [...world.stage.G.filter((g) => g != grounds[airKey()]), ...beastGroups(), ...commonsGroups(), ...parkGroups(), ...playGroups(), ...wonderGroups(), ...trainGroups(), ...pondGroups(), ...bandGroups()],
      true,
    )
    .find((i) => i.object.material != MAT.gs && i.object.material != MAT.po);
  let g = o && o.object;
  while (g && !g.userData.t) g = g.parent;
  return g || null;
};
/** What of mine is under a finger, or right beside: a bench is mostly gaps. */
const NEARBY = [[0, 0], [0, 9], [0, -9], [9, 0], [-9, 0]];
const ownThing = (X, Y) => NEARBY.map(([x, y]) => hit(X + x, Y + y)?.userData.t).find((t) => /^(it:|yard:)/.test(t)) ?? (hit(X, Y)?.userData.t == "house:" + mine() ? "house" : null);
/** What is under the finger while decorating. */
const under = (X, Y) => touched(hit(X, Y)?.userData.t, groundAt(X, Y));

canvas.addEventListener("contextmenu", (e) => e.preventDefault());
/** With a mouse: a hand over what opens something, and its mark lights up. */
let pointed = null;
let looked = 0;
/** Whoever touches the picture has seen enough of the vault. */
canvas.addEventListener("pointerdown", () => (arrival = arrival && 1));
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType != "mouse" || pointers.size || world.scene.t == "band" || world.edit || now() - looked < 90) return;
  looked = now();
  const who = personAt(e.clientX, e.clientY);
  // In the village, the houses are many and speak for themselves: only the people.
  const t = who ? "who:" + who.id : world.scene.t == "village" ? null : (hit(e.clientX, e.clientY)?.userData.t ?? null);
  const good = t && (!t.startsWith("it:") || (PIECES[homeHere().items[+t.slice(3)]?.k]?.use || homeHere().dry.has(+t.slice(3)))) ? t : null;
  if (good == pointed) return;
  pointed = good;
  canvas.style.cursor = good ? "pointer" : "";
  lightUp();
});
/** The marks of what is near me, or under the mouse. */
function lightUp() {
  for (const l of signs) if (l.t) l.e.classList.toggle("vg-on", l.t == near?.t || l.t == pointed);
}
/**
 * On a computer, the mouse can lead the view by itself, without holding anything: one walks with ZQSD (or the arrows) and looks
 * around with the mouse, as in the games seen from behind one's character. A click does what is near; Escape gives the mouse back.
 */
export const looking = () => document.pointerLockElement == canvas;
/** Given back for a panel or for decorating: the next click on the picture takes it again. */
let paused = false;
export function look(yes) {
  if (!yes) return paused = false, void (looking() && document.exitPointerLock());
  if (looking() || world.edit || world.scene.t == "band" || inTower()) return;
  paused = false;
  // A promise, or nothing at all in some browsers; refused, everything stays as it was.
  Promise.resolve(canvas.requestPointerLock()).catch(() => {});
}
document.addEventListener("pointerlockchange", () => {
  if (looking()) {
    if (aloft()) descend();
    pointed = null;
    canvas.style.cursor = "";
    lightUp();
    obey();
    Object.assign(target, { d: Math.min(target.d, 17), p: Math.min(target.p, 0.42), follow: true });
  } else press(false);
  on.onMouseLook?.(looking() || paused);
});
document.addEventListener("mousemove", (e) => {
  if (!looking()) return;
  // Some browsers answer one move with a leap.
  const [mx, my] = [e.movementX, e.movementY].map((v) => clamp(v, -160, 160));
  target.a = turnsFree() ? target.a - mx * 0.0032 : clamp(target.a - mx * 0.0032, 0.1, 1.47);
  target.p = clamp(target.p + my * 0.0024, inLibrary() ? -1.05 : 0.16, 1.35);
});
canvas.addEventListener(
  "pointerdown",
  (e) => {
    if (!looking()) return void (paused && e.pointerType == "mouse" && e.button == 0 && look(true));
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.button) return;
    if (armed()) press(true);
    else if (near) act();
  },
  true,
);
canvas.addEventListener("pointerup", () => looking() && press(false), true);
/** What opens needs the mouse. */
function lendMouse() {
  if (!looking() || !(world.edit || inTower() || document.querySelector(".vg-panel, dialog[open]"))) return;
  paused = !inTower();
  document.exitPointerLock();
}
/** A finger that stays on something of mine takes hold of it, to move it; done from the start with what is chosen already. */
const HELD_MS = 420;
let pressing = 0;
function takeHold() {
  if (!grip || grip.moved || grip.wall || pointers.size != 1 || world.scene.t == "band" || popping) return;
  const tag = world.edit ? grip.on : personAt(grip.x, grip.y) ? null : ownThing(grip.x, grip.y);
  if (!tag || !/^(it:|yard:|house$)/.test(tag)) return;
  if (!world.edit) {
    if (tag.startsWith("it:") && world.scene.i != mine()) return;
    on.onLift?.(tag);
    if (!world.edit) return;
  }
  const from = groundAt(grip.x, grip.y);
  if (!from || !grab(tag, from)) return;
  choose(tag);
  grip.moved = true;
  drag(from);
  navigator.vibrate?.(12);
  shadowsDue = true;
}
canvas.addEventListener("pointerdown", (e) => {
  obey();
  clearTimeout(pressing);
  if (e.button == 0) pressing = setTimeout(takeHold, HELD_MS);
  document.activeElement?.blur?.();
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  canvas.setPointerCapture(e.pointerId);
  if (holding()) {
    // A second finger: it is the view that is being moved, after all.
    letGo();
    build();
  }
  letLead();
  if (pointers.size == 1) grip = { x: e.clientX, y: e.clientY, at: now(), from: { ...target }, moved: false, turn: e.button == 2 || e.ctrlKey || e.shiftKey, on: world.edit ? under(e.clientX, e.clientY) : null };
  if (world.walling && pointers.size == 1) {
    const at = groundAt(e.clientX, e.clientY);
    grip.on = null;
    grip.wall = !grip.turn && !!at && startWall(at);
    shadowsDue = true;
  } else if (world.paint && pointers.size == 1) {
    const at = groundAt(e.clientX, e.clientY);
    grip.on = null;
    grip.paint = !grip.turn && startPaint(caster.ray.origin, caster.ray.direction, at);
    grip.last = [e.clientX, e.clientY];
    shadowsDue = true;
  } else if (grip && pointers.size > 1) {
    // Two fingers: it is the view, not a wall nor a brush.
    endWall();
    endPaint();
    grip.wall = grip.paint = false;
    const [a, b] = [...pointers.values()];
    grip = { ...grip, moved: true, from: { ...target }, pinch: [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(b[1] - a[1], b[0] - a[0])], middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turned: 0 };
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId) || !grip) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  // Inside, two walls stand: the camera stays on the open side.
  const side = (a) => (turnsFree() ? a : clamp(a, 0.1, 1.47));
  if (world.scene.t != "band" && pointers.size > 1 && grip.pinch) {
    const [a, b] = [...pointers.values()];
    pull((grip.from.d * grip.pinch[0]) / Math.hypot(a[0] - b[0], a[1] - b[1]));
    // Two fingers are never quite straight: the view only turns once they really do.
    let w = Math.atan2(b[1] - a[1], b[0] - a[0]) - grip.pinch[1];
    w = Math.atan2(Math.sin(w), Math.cos(w));
    if (!grip.turned && Math.abs(w) > 0.24) grip.turned = Math.sign(w) * 0.24;
    if (grip.turned) target.a = side(grip.from.a + w - grip.turned);
    const mx = (a[0] + b[0]) / 2 - grip.middle[0],
      my = (a[1] + b[1]) / 2 - grip.middle[1];
    if (!aloft() && (grip.slid || Math.hypot(mx, my) > 14)) {
      grip.slid = true;
      // Among the books, two fingers look around, up to the last storeys.
      if (inLibrary()) return void Object.assign(target, { a: grip.from.a - mx * 0.006, p: grip.from.p + my * 0.006 });
      slideView(mx, my);
    }
    return;
  }
  if (grip.wall) {
    const at = groundAt(e.clientX, e.clientY);
    if (at) drawWall(at);
    return;
  }
  if (grip.paint) {
    // A quick finger leaves no gap behind.
    const [x, y] = grip.last,
      n = Math.max(1, Math.ceil(Math.hypot(e.clientX - x, e.clientY - y) / 9));
    for (let i = 1; i <= n; i++) {
      const at = groundAt(x + ((e.clientX - x) * i) / n, y + ((e.clientY - y) * i) / n);
      drawPaint(caster.ray.origin, caster.ray.direction, at);
    }
    grip.last = [e.clientX, e.clientY];
    return;
  }
  const dx = e.clientX - grip.x,
    dy = e.clientY - grip.y;
  if (!grip.moved && Math.hypot(dx, dy) < 7) return;
  clearTimeout(pressing);
  // A finger that slides moves the view, unless it is on what is chosen; a mouse takes things directly.
  if (world.edit && !grip.moved && !grip.turn && grip.on && (e.pointerType == "mouse" || grip.on == world.sel)) {
    const from = groundAt(grip.x, grip.y);
    if (from && grab(grip.on, from)) choose(grip.on);
  }
  grip.moved = true;
  if (holding()) {
    const q = groundAt(e.clientX, e.clientY);
    if (q) drag(q);
    if (!coarse) shadowsDue = true;
    return;
  }
  if (world.scene.t == "band") {
    const seen = bandWidth(),
      { w } = world.stage;
    target.x = seen > w ? w / 2 : clamp(grip.from.x - (dx * bandHeight()) / world.height, seen / 2 - 4, w - seen / 2 + 4);
    return;
  }
  // One finger of the two was lifted: the other doesn't start anything.
  if (grip.pinch || inTower()) return;
  // Aboard the train there is nowhere to walk to: one looks around.
  if (aboard() || (inLibrary() && !stick && !leads(e))) return lookAbout(dx, dy);
  if (stick || leads(e)) {
    if (!stick) {
      on.onLead?.();
      stick = { x: grip.x, y: grip.y, m: 0 };
      bound = null;
      obey();
      labels.append(ring);
    }
    return lead(e);
  }
  // The planet turns under the finger.
  if (grip.turn || aloft()) {
    target.a = side(grip.from.a - dx * 0.007);
    target.p = clamp(grip.from.p + dy * 0.005, 0.16, 1.35);
    return;
  }
  slideView(dx, dy);
});
/** By how much since the last time: the train has its own way of looking, to which this is added (train.js). */
function lookAbout(dx, dy) {
  target.a -= (dx - (grip.seen?.[0] ?? 0)) * 0.007;
  target.p += (dy - (grip.seen?.[1] ?? 0)) * 0.005;
  grip.seen = [dx, dy];
}
/** The view slides with the hand, in pixels from where it took hold. */
function slideView(dx, dy) {
  const k = (2 * view.d * Math.tan((lens.fov * Math.PI) / 360)) / world.height,
    s = Math.sin(view.a),
    c = Math.cos(view.a),
    r = -dx * k,
    f = (dy * k) / Math.sin(view.p),
    wild = world.scene.t == "village" && !world.edit,
    [x0, y0, x1, y1] = extent().map((v, n) => (wild && n == 0 ? Math.min(v, EDGE.x0 - 4) : wild && n == 1 ? WILD.y0 : v));
  target.follow = false;
  target.x = clamp(grip.from.x + r * c - f * s, x0 - 2, x1 + 2);
  target.y = clamp(grip.from.y - r * s - f * c, y0 - 2, y1 + 2);
}
function release(e) {
  clearTimeout(pressing);
  letLead();
  if (!pointers.delete(e.pointerId) || !grip || pointers.size) return;
  const { moved, on: found, wall, paint } = grip;
  secret(moved ? swiped(e) : "ba");
  grip = null;
  if (holding()) {
    const q = drop();
    if (e.type == "pointercancel" || !q) return mark();
    loose = true;
    return on.onDrop?.(q.tag, q.x, q.y);
  }
  if (wall) {
    const w = endWall();
    if (w && e.type != "pointercancel") on.onWalls?.(w.lines, w.up);
    return;
  }
  if (paint) {
    const spots = endPaint();
    if (spots?.length && e.type != "pointercancel") on.onPaint?.(spots);
    return;
  }
  if (world.walling || world.paint) return;
  if (world.edit && !moved && e.type != "pointercancel") return found?.startsWith("new:") ? touch(found) : choose(found);
  if (moved || e.type == "pointercancel" || popping || takingSword() || suiting() || punished() || led() || repelled() || climbing() || aboard()) return;
  if (aloft()) return descend();
  // In the tower, one only points at a foe; or one hurries them along.
  if (inTower()) {
    const r = canvas.getBoundingClientRect(),
      f = foeAt(e.clientX - r.left, e.clientY - r.top);
    hurry();
    return f == null ? undefined : on.onFoe?.(f);
  }
  // What was open closes, unless what is touched opens something else.
  on.onAway?.();
  if (world.scene.t == "band") return on.onEnter?.(null);
  const who = personAt(e.clientX, e.clientY);
  if (who) return touchPerson(who);
  if (inLibrary()) return;
  const g = hit(e.clientX, e.clientY);
  // Something of my garden: one walks to it, as to any place.
  if (g && !g.userData.t.startsWith("yard:") && touch(g.userData.t) !== false) return;
  const box = canvas.getBoundingClientRect();
  const there = !g && farAt(e.clientX - box.left, e.clientY - box.top);
  if (there) return touch(there == "town" ? towardsTown() : barred() ? "aller:aura" : "aller:est");
  const q = groundAt(e.clientX, e.clientY);
  if (q) getUpAgain();
  if (q && !skateTo(q[0] - 0.5, q[1] - 0.5)) walk(world.me, Math.floor(q[0]), Math.floor(q[1]), true);
}
canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);
canvas.addEventListener(
  "wheel",
  (e) => {
    if (world.scene.t == "band") return;
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.1 : 0.91);
  },
  { passive: false },
);

// ───────── The code everyone tries one day ─────────

const CODE = ["u", "u", "d", "d", "l", "r", "l", "r", "b", "a"];
let typed = 0;
/** One more key, or one more swipe of a finger: « ba » is a tap, which stands for either letter. */
function secret(k) {
  if (world.edit || popping || inLibrary() || world.scene.t == "band") return void (typed = 0);
  typed = k == CODE[typed] || (k == "ba" && typed > 7) ? typed + 1 : k == "u" ? (typed == 2 ? 2 : 1) : 0;
  if (typed < CODE.length) return;
  typed = 0;
  everyoneDances();
}
/** A finger that goes quickly one way: which. */
function swiped(e) {
  const dx = e.clientX - grip.x,
    dy = e.clientY - grip.y,
    far = Math.max(Math.abs(dx), Math.abs(dy));
  if (grip.pinch || far < 36 || now() - grip.at > 600) return "";
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u";
}
/** In the Agora, much more than that. */
function everyoneDances() {
  keys.clear();
  near = null;
  on.onNear?.(null);
  if (startShake(coarse || pace.level > 1 ? 20 : 40)) return;
  danceNow(true);
  burst(now(), world.me.x + 0.5, world.me.y + 0.5, (world.me.base || 0) + 1.4, { n: 50, colors: ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff"], wide: 1.8, up: 4, fall: 4, life: 2.2, size: 0.15 });
  say(world.me, "🎶 Tout le monde danse !", 3000);
}

const ARROWS = { ArrowRight: "r", ArrowLeft: "l", ArrowUp: "u", ArrowDown: "d" };
/** The same under the left hand, wherever these letters are printed: ZQSD here, WASD elsewhere. */
const LETTERS = { KeyW: "u", KeyA: "l", KeyS: "d", KeyD: "r" };
const way = (e) => ARROWS[e.key] ?? (world.edit ? undefined : LETTERS[e.code]);
function keydown(e) {
  const at = document.activeElement;
  // On its own page, a button just clicked doesn't keep the arrows: only what is written in or chosen from does.
  const free = !at || at == document.body || host?.contains(at) || (world.scene.t != "band" && !at.closest("input, textarea, select, [contenteditable], [role=radiogroup], .vg-panel"));
  // Written in a field that let go of itself on « Enter »: that key was its own.
  if (e.target != at && e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (stopped || hidden || !free || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
  const k = way(e);
  // « B » and « A » of the code are letters, even where one of them also leads somewhere.
  if (!e.repeat) secret(ARROWS[e.key] ?? e.key.toLowerCase());
  if (shaking()) return k && e.preventDefault();
  if (k) obey();
  if (k && (world.scene.t != "band" || k == "l" || k == "r")) {
    if (world.edit) {
      if (!world.sel || world.sel.startsWith("room:")) return;
      e.preventDefault();
      return nudge(k);
    }
    e.preventDefault();
    if (aloft()) descend();
    bound = null;
    if (e.repeat && !released) return;
    released = true;
    keys.add(k);
  } else if (e.key == " " && armed() && !at?.closest?.("button, a")) {
    e.preventDefault();
    if (!e.repeat) press(true);
  } else if ((e.key == "Enter" ? at == document.body : e.code == "KeyE" && !e.repeat && !world.edit) && near) {
    e.preventDefault();
    act();
  } else if (e.code == "KeyC" && !e.repeat && !coarse && !world.edit) look(!looking());
}
addEventListener("keydown", keydown);
addEventListener("keyup", (e) => {
  keys.delete(ARROWS[e.key] ?? LETTERS[e.code]);
  if (e.key == " ") press(false);
});
addEventListener("blur", () => {
  keys.clear();
  letLead();
});

// A phone may take the graphics back: everything is drawn again when they return.
canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
canvas.addEventListener("webglcontextrestored", () => {
  strike();
  prune(discard, true);
  books?.leaveLibrary();
  for (const k in grounds) delete grounds[k];
  if (world.me) build();
});

const watcher = new ResizeObserver(() => {
  if (stopped || !world.me) return;
  const wasPhone = isPhone(),
    framed = isFit() && !popping;
  measure();
  // The band isn't the same on a phone and on a computer.
  if (world.scene.t == "band" && wasPhone != isPhone()) return go({ t: "band" });
  if (aloft()) target.d = farthest();
  else if (framed) fit();
});

// ───────── What the page can ask ─────────

/** Back where I was when I left, as told by `spot` (domain/spot.ts), or as near as one can stand today. */
function goBackTo({ s, x, y }) {
  const [k, a, up] = s.split(":"),
    cell = [Math.round(x), Math.round(y)],
    i = k == "home" ? world.homes.findIndex((h) => h.id == a) : k == "musee" ? (+a < 0 ? +a : world.rooms.findIndex((r) => r.id == s.slice(6))) : 0;
  // One doesn't get on a moving train, nor back into the middle of a fight; and the woods never let one start again from the middle.
  if (k == "train") return go({ t: "village" }, DOORSTEP(0));
  if (k == "tour") return go({ t: "est" }, TOWER_GATE);
  if (k == "bois") return go({ t: "village" }, AT_GATE);
  // The labyrinth isn't the same twice: back in front of its door.
  if (k == "livres") return go(...libraryWayOut());
  if (k == "home") return i < 0 ? go({ t: "village" }) : (go({ t: "home", i, up: !!up }, cell), standSafe(cell));
  // Its rooms aren't known yet, on arriving: from the corridor they are a step away.
  if (k == "musee") return +a < 0 ? (go({ t: "musee", i: +a }, cell), standSafe(cell)) : go({ t: "musee", i: i < 0 ? HALLWAY : i }, i < 0 ? undefined : cell);
  if (k == "salle") return isRoom(a) ? (go({ t: "salle", i: a }, cell), standSafe(cell)) : go({ t: "village" });
  go({ t: k }, cell);
  standSafe(cell);
}
/** Something may stand there by now, or I was sitting on it: beside it, then. */
function standSafe(cell) {
  const { me } = world;
  [me.x, me.y] = reached(cell) ? cell : nearest(...cell);
  stand(me);
  target.follow = true;
  snap();
}
/** Shows the engine in an element of the page: `scene` is « band », « village », « agora » or « home » (with the home's id). `back`: where I was the last time, rather than `scene`. */
export function mount(element, scene, homeId, listeners, asReveal, back = null) {
  clearTimeout(resting);
  host = element;
  on = listeners;
  hidden = false;
  element.append(canvas, mistSheet, labels);
  watcher.disconnect();
  watcher.observe(element);
  measure();
  // Arriving: a door too, that opens on a village that is ready. Not over the band of the home page, nor over the reveal.
  if (!asReveal && scene != "band") {
    const [k, a] = (back?.s ?? scene).split(":");
    shutDoor(host, ...doorTo({ t: k == "home" || k == "train" ? "village" : k == "livres" ? "agora" : k, i: k == "salle" ? a : k == "musee" ? +a : undefined }));
    builtBehind();
    // While the village is being built, the graphics card gets ready to draw it.
    askAhead(renderer, [sun, daylight], samples());
  }
  if (asReveal) reveal();
  else if (back) goBackTo(back);
  else goTo(scene, homeId);
  if (behindDoor()) askPrograms(renderer);
  if (stopped) {
    stopped = false;
    last = now();
    requestAnimationFrame(frame);
  }
}
/** Stops, unless another element has taken the engine meanwhile. */
export function unmount(element) {
  if (host != element) return;
  endShake(true);
  endParty();
  dismissProfessor();
  sweepDust();
  stopped = true;
  watcher.disconnect();
  keys.clear();
  canvas.remove();
  mistSheet.remove();
  labels.remove();
  dropDoor();
  onOpening = null;
  forgetPrograms();
  host = null;
  on = {};
  resting = setTimeout(rest, 60_000);
}
/** Nobody has looked at the village for a minute: the memory it took goes back to the device. */
let resting = 0;
function rest() {
  strike();
  clearQuarters(null, discard);
  leaveHers();
  books?.leaveLibrary();
  washAway();
  prune(discard, true);
  dismissWild();
  dismissCommons();
  dismissPark();
  dismissBand();
  dismissPlay();
  dismissWonders();
  dismissTrain();
  dismissPond();
  clearSky();
  smoke = gone(smoke);
  flakes = gone(flakes);
  for (const k in grounds) {
    grounds[k].traverse((o) => o.geometry && o.geometry.dispose());
    delete grounds[k];
  }
  renderer.shadowMap.needsUpdate = true;
  renderer.setSize(1, 1, false);
  world.width = 0;
}
/** Nothing is drawn while the band is out of sight. */
export function pause(yes) {
  hidden = yes;
  settlePace(700);
}

/** Calls back once the first picture is really there. */
export const onceShown = (f) => (whenShown = f);

/**
 * What the scenery I am in is made of: only when that changes is it built again, which is felt on a phone. Somebody who arrives
 * across the village, or puts a chair in their living room, changes nothing in the Agora; a look or a place doesn't either.
 */
function sceneryOf(data) {
  const { t, i } = world.scene,
    founders = [world.founders, data.builder],
    abroad = [airKey(), t];
  if (t == "home") {
    const h = world.homes[i],
      mine = data.homes.find((q) => q.id == h?.id);
    return JSON.stringify([abroad, mine, h?.who.map(online), h?.kids.map(abed), data.notes[h?.id], data.words[h?.id], data.thirsty[h?.id], data.unread, data.chest, data.trophies, data.birthdays]);
  }
  if (t == "agora" || t == "musee") return JSON.stringify([abroad, founders, data.trophies]);
  if (t == "est" || t == "bois" || t == "sud") return JSON.stringify([abroad, founders, data.east]);
  if (t == "salle" || t == "livres") return JSON.stringify(abroad);
  return JSON.stringify([
    abroad,
    founders,
    data.homes.map((h) => [h.id, h.up, h.plot, h.wood, h.house, h.members, h.kids.map((k) => [k.id, k.baby, k.name, abed(k)])]),
    data.chest, data.notes, data.words, data.news, data.unread, data.snowman, data.birthdays, data.east,
  ]);
}
/** Which houses are lit, as soon as one of theirs is there. In the village, it waits until I stand still: the whole of it is built again. */
const litHomes = () => (world.scene.t == "village" ? world.homes.map(awake).join() : "");
let knownLit = "";
let litDue = false;
let known = "";
let knownPlaces = "";
/** Who lives there and who is here now (ui/types.ts › VillageWorld). Draws again only what has changed. */
export function update(data) {
  latest = data;
  const before = new Map(world.people.map((p) => [p.id, p]));
  world.people = data.people.map((p) =>
    Object.assign(before.get(p.id) ?? { id: p.id, x: 0, y: 0, a: 0 }, { n: p.name, o: p.look, on: p.online, doing: p.doing, corner: p.corner ?? (partying() ? before.get(p.id)?.corner : null) }),
  );
  for (const [id, q] of before) if (!data.people.some((p) => p.id == id)) leaveStage(q, true);
  world.me = world.people.find((p) => p.id == data.me);
  world.season = data.season;
  world.sun = sunHeight(Date.now());
  world.founders = data.founders.flatMap((f) => data.people.filter((p) => p.id == f.id).map((p) => ({ id: p.id, n: p.name, seat: f.seat, totem: f.totem, motto: f.motto, look: f.totem ? sitterOf(p.look, f.totem) : null })));
  void recall();
  world.trophies = data.trophies;
  world.chest = data.chest;
  world.builder = data.builder;
  world.commons = data.commons;
  world.strays = [Object.assign(world.strays?.[0] ?? { id: VILLAGE_CAT.id, dog: 1, cat: 1, mind: catMind, x: 0, y: 0, a: 0, seg: 0 }, { n: VILLAGE_CAT.n, o: { coat: VILLAGE_CAT.c }, home: null, homeId: null, den: denOf(data.play ?? 6) })];
  world.park = data.park ?? 5;
  world.play = data.play ?? 6;
  world.east = data.east;
  world.board = { notes: data.notes[AGORA_BOARD] ?? [], word: data.words[AGORA_BOARD] ?? null, news: data.news };
  world.unread = data.unread;
  data.found.forEach((k) => world.found.add(k));
  world.snowman = data.snowman;
  world.birthdays = data.birthdays;
  const actors = new Map(world.homes.flatMap((h) => [...h.kids, ...h.dogs, ...h.cats]).map((q) => [q.id, q]));
  const inside = world.scene.t == "home" ? world.homes[world.scene.i]?.id : null;
  // Those that stand: who hasn't chosen a plot yet has no house anywhere.
  const all = data.homes.map((h, n) => ({ ...h, n })).filter((h) => h.up && h.plot != null);
  world.homes = all.map((h, home) => ({
    ...h.house,
    up: true,
    id: h.id,
    plot: h.plot,
    wood: h.wood ?? null,
    // Its rank in the club: nothing of how it looks changes when another one appears.
    n: h.n,
    who: h.members,
    came: h.members.filter((id) => data.people.find((p) => p.id == id)?.came),
    notes: data.notes[h.id] ?? [],
    // Which of its things would like some water: where they are in `items`.
    dry: new Map((data.thirsty[h.id] ?? []).flatMap((id) => (plantsOf(h.house.items).has(id) ? [[plantsOf(h.house.items).get(id), id]] : []))),
    // The same upstairs.
    dryAbove: new Map((data.thirsty[h.id] ?? []).flatMap((id) => { const all = plantsOf(h.house.top?.items ?? [], "u"); return all.has(id) ? [[all.get(id), id]] : []; })),
    word: data.words[h.id] ?? null,
    names: h.members.map((id) => world.people.find((p) => p.id == id)?.n ?? "un membre"),
    lights: h.house.lights === false ? 0 : 1,
    kids: h.kids.map((k) =>
      Object.assign(actors.get(k.id) ?? { id: k.id, kid: 1, x: 0, y: 0, a: 0 }, { n: k.name, named: k.named, baby: k.baby, alone: k.alone, bed: k.bed, o: worn(k), home }),
    ),
    dogs: h.house.dogs.map((d, j) => {
      const id = `${h.id}-${j}`;
      return Object.assign(actors.get(id) ?? { id, dog: 1, x: 0, y: 0, a: 0, seg: 0 }, { n: d.n, o: { coat: d.c }, home });
    }),
    // `dog`: an animal, with the same joints and the same gestures; what it feels like doing is its own.
    cats: (h.house.cats ?? []).map((c, j) => {
      const id = `${h.id}-chat${j}`;
      return Object.assign(actors.get(id) ?? { id, dog: 1, cat: 1, mind: catMind, x: 0, y: 0, a: 0, seg: 0 }, { n: c.n, o: { coat: c.c }, home, homeId: h.id });
    }),
  }));
  // I am in the same house, whatever its rank has become.
  if (inside) world.scene.i = world.homes.findIndex((h) => h.id == inside);
  layOut();
  const { t, i } = world.scene;
  const now_ = sceneryOf(data);
  const moved_ = JSON.stringify(data.people.filter((p) => p.online).map((p) => [p.id, p.corner]));
  const moved = moved_ != knownPlaces;
  knownPlaces = moved_;
  const changed = now_ != known || loose;
  loose = false;
  known = now_;
  if (stopped || !world.me) return;
  litDue = !changed && litHomes() != knownLit;
  // The garden and the goats change by themselves: the village isn't built again for a carrot.
  if (!changed && callCommons()) shadowsDue = true;
  // Midnight doesn't wait: nothing in the Agora comes from the houses, so it isn't built again for them.
  if (busyParty()) return world.cast.forEach((q) => (q.dog ? null : dress(q)));
  if (!changed) {
    world.cast.forEach((q) => (q.dog ? null : dress(q)));
    if (!moved) return;
    nameAgora();
    return t == "band" || (t == "home" && !world.homes[i]) ? undefined : comeAndGo();
  }
  // A fight is not interrupted by who comes and goes in the village.
  if (t == "tour") return dress(world.me);
  if (t == "train") return world.cast.forEach(dress);
  if (t == "livres") return world.cast.forEach(dress), comeAndGo();
  // Someone took the staircase away: down again.
  if (t == "home" && world.scene.up && world.homes[i] && !topOf(world.homes[i])) return go({ t: "home", i });
  if ((t == "home" && !world.homes[i]) || (t == "est" && world.east.way == "shut")) return go({ t: "village" });
  if (t == "musee" && i == -1 && !world.founders.length) return go({ t: "agora" });
  if (t == "band") {
    const { x, moved } = world.me;
    const eye = target.x;
    go({ t: "band" });
    if (moved) Object.assign(world.me, { x: clamp(x, 0.5, world.stage.w - 1.5), moved });
    if (moved && bandWidth() < world.stage.w - 4) view.x = target.x = eye;
    return;
  }
  // Elsewhere I stay where I am; those who left go, those who came arrive.
  build();
  comeAndGo();
  // The children too go to bed and get up.
  world.homes.forEach((h, j) => {
    if (t == "home" ? j != i : t != "village") return;
    const [x, y] = doorOf(j);
    kidsOut(h).forEach((k, n) => {
      const here = world.cast.includes(k);
      if (here && !kidsUp(h).includes(k)) {
        leaveStage(k);
        world.cast = world.cast.filter((z) => z != k);
      } else if (!here && n < 3 && kidsUp(h).includes(k) && (t != "home" || onThisFloor(k.id))) { if (Math.random() >= 0.5 || !goPlay(k, true)) enter(k, ...(t == "home" ? somewhere() : [x + 2 + n, y])); }
    });
  });
  // A dog that has just arrived comes out at once.
  world.homes.forEach((h, j) => {
    const dog = h.dogs[0];
    if (!dog || world.cast.includes(dog) || !awake(h) || (t == "home" ? j != i || (world.scene.up && masterOf(dog) != world.me) : t != "village")) return;
    const [x, y] = t == "home" ? somewhere() : doorOf(j);
    callDog(dog, x, y);
  });
}

/** The plots, the roads and the edges of the village; the ground is made again when they change. */
function layOut() {
  world.lots = world.homes.map((h) => [lotOf(h.plot).x, lotOf(h.plot).y]);
  world.gates = world.homes.map((h) => gateOf(lotOf(h.plot)));
  const all = [...new Set([world.park, world.play, ...world.homes.map((h) => h.plot), ...world.offer])].map(lotOf),
    woods = world.homes.flatMap((h) => (h.wood ? [besideOf(lotOf(h.plot), h.wood)] : [])),
    ground = all.map((l) => [l.x, l.y]);
  const plan = JSON.stringify([ground.slice().sort(), woods]);
  if (world.roads.length && plan == world.plan) return;
  world.plan = plan;
  world.ground = ground;
  world.woods = woods.map((l) => [l.x, l.y]);
  world.roads = roads(all);
  // As far as the woods too.
  all.push(...woods);
  world.bounds = {
    x0: Math.min(-7, ...all.map((l) => l.x - 1)),
    y0: -7,
    x1: Math.max(49, ...all.map((l) => l.x + PLOT + 1)),
    y1: Math.max(49, ...all.map((l) => l.y + PLOT + 1)),
  };
  for (const k in grounds) {
    grounds[k].traverse((o) => o.geometry && o.geometry.dispose());
    space.remove(grounds[k]);
    delete grounds[k];
  }
}

/** Those who have gone elsewhere leave the stage, by the door of the Agora when that is where they go; those who come arrive. */
function comeAndGo() {
  const { t, i } = world.scene;
  for (const q of [...world.cast]) {
    if (q.npc || q.aboard != null) continue;
    // Their own page says where they are now: no need to see them off.
    if (isLed(q) && !belongs(q)) {
      vanish(q);
      continue;
    }
    if (belongs(q)) {
      // Another corner: they walk there.
      if (t == "agora" && q != world.me && !isLed(q) && q.job && q.job.o.z != q.corner) settleIn(q, cornerAt(q), [Math.round(q.x), Math.round(q.y)]);
      if (t == "village" && q != world.me && !isLed(q) && !q.kid && !q.dog) {
        const sat = q.job?.o.k == "terrasse" ? q.job.o.z : null;
        if (sat && sat != q.corner) getUp(q);
        if (!sat || sat != q.corner) sitOut(q);
      }
      q.off = false;
      continue;
    }
    if (q.on && !still && !world.edit && (t == "village" || t == "agora")) {
      getUp(q);
      const j = housed(q) && t == "village" ? world.homes.findIndex((h) => h.who.includes(q.id)) : -1;
      walk(q, ...(t == "agora" ? HALL_ENTRY : j < 0 ? AGORA_DOOR : doorOf(j)));
      q.off = true;
    } else {
      leaveStage(q);
      world.cast = world.cast.filter((z) => z != q);
    }
  }
  others()
    .filter((q) => belongs(q) && !world.cast.includes(q))
    .slice(0, 12)
    .forEach((q) => (isLed(q) && !partying() ? appear(q) : t == "agora" ? settleIn(q, cornerAt(q), HALL_ENTRY) : t == "salle" ? settleIn(q, ROOMS[i].counter.at, ROOMS[i].exit) : (enter(q, ...somewhere()), sitOut(q))));
}

/** The door one is walking to, to go through it. */
let bound = null;
const atDoor = (d) => Math.hypot(d.x - world.me.x, d.y - world.me.y) < 1.5;
/** On foot, through the doors: out of where I am, along the paths, up to that door; and through it if `enters`. */
export function walkTo(scene, homeId, enters = true) {
  const { me } = world,
    i = homeId ? world.homes.findIndex((h) => h.id == homeId) : mine();
  if (world.edit || shaking() || popping || !me) return;
  if (aloft()) descend();
  bound = null;
  if (scene == world.scene.t && (scene != "home" || i == world.scene.i)) return fit();
  if (isHers()) go(...herWayOut(TEMPLE));
  if (inLibrary()) go(...libraryWayOut());
  if (inShell() != null) go(...shellWayOut(inShell()));
  if (world.scene.t == "musee") {
    go({ t: "agora" }, [Math.floor(MUSEUM_DOOR[0]), 1]);
    if (scene == "agora") return;
  }
  if (world.scene.t != "village") {
    touch("ville");
    // Out first, and on foot from there.
    if (behindDoor()) return void (onOpening = scene == "village" ? null : () => walkTo(scene, homeId, enters));
  }
  if (scene == "village") return;
  const door = world.stage.acts.find((a) => a.t == (scene == "agora" ? "go" : "enter:" + i));
  if (!door) return goTo(scene, homeId);
  obey();
  walk(me, ...(scene == "agora" ? AGORA_DOOR : [door.x, door.y]), true);
  // A garden that leaves no way to its door doesn't lock anyone out.
  if (!me.path && !atDoor(door)) return goTo(scene, homeId);
  target.d = Math.min(target.d, 40);
  target.follow = true;
  if (enters) bound = door;
}
/** Up to a door of the room I am in, and through it. */
function walkThrough(t) {
  // The nearest, when several lead there: « est » is any of the roads that go east.
  const { me } = world,
    far = (a) => Math.hypot(a.x - me.x, a.y - me.y),
    door = world.stage.acts.filter((a) => a.t == t || a.t.startsWith(t + ":")).sort((a, b) => far(a) - far(b))[0];
  if (!door) return;
  obey();
  walk(world.me, Math.round(door.x), Math.max(0, Math.round(door.y)), true);
  if (!world.me.path && !atDoor(door)) return touch(t);
  bound = door;
}
/** What hangs in the museum, room by room. */
export function exhibit(rooms) {
  const same = JSON.stringify(rooms) == JSON.stringify(world.rooms),
    { i } = world.scene,
    here = world.rooms[i]?.id;
  world.rooms = rooms;
  if (same || stopped || world.scene.t != "musee") return;
  if (i == HALLWAY) return build();
  // In the other wings nothing hangs of the club.
  if (i < 0) return;
  // Another hall may have one room more, or one less: mine isn't at the same place any more.
  const now = rooms.findIndex((r) => r.id == here);
  if (now < 0) return go({ t: "musee", i: HALLWAY });
  if (now != i) return go({ t: "musee", i: now }, [Math.round(world.me.x), Math.round(world.me.y)]);
  build();
}
/** The pictures of the last recos, on their table in the tea room. */
export function display(list) {
  if (showCovers(list) && !stopped) build();
}
/** In front of that frame, wherever it hangs. */
export function showWork(id) {
  const i = world.rooms.findIndex((r) => r.works.some((w) => w.id == id));
  if (i >= 0 && (world.scene.t != "musee" || world.scene.i != i)) go({ t: "musee", i });
  return i >= 0;
}
/** There at last, or gone elsewhere meanwhile. */
function throughDoor() {
  if (!bound || world.me.path || behindDoor()) return;
  // The scene may have been drawn again on the way: the same door, though another object.
  const door = world.stage.acts.find((a) => a.t == bound.t && atDoor(a));
  bound = null;
  if (door) touch(door.t);
}

export function goTo(scene, homeId) {
  if (scene == "salle") return go(isRoom(homeId) ? { t: "salle", i: homeId } : { t: "village" });
  const i = homeId ? world.homes.findIndex((h) => h.id == homeId) : mine();
  if (scene == "home" && i < 0) scene = "village";
  go(scene == "home" ? { t: "home", i } : { t: scene });
}
// ───────── The tower of the east ─────────

export { acting, aimAt, hurry, playBeats, setCards } from "./fight";
/** Into the tower, on this floor of this climb; `door`: by the one chosen, from the floor below. */
export async function climb(run, door = null) {
  const from = world.scene;
  readySound();
  if (door != null) await walkToDoor(door);
  if (stopped || world.scene != from) return;
  if (!still) {
    canvas.style.transition = "opacity 0.22s";
    canvas.style.opacity = 0;
    await new Promise((f) => setTimeout(f, 230));
    canvas.style.opacity = "";
    if (stopped || world.scene != from) return;
  }
  // The room is known before it is built.
  setFloor(run, true);
  if (inTower()) {
    build();
    fit();
    snap();
  } else go({ t: "tour" });
}
/** Back in front of its gate. */
export const comeDown = () => inTower() && go({ t: "est" }, TOWER_GATE);

/** Does what the « near » button says. */
/** The sword's button, down then up. */
export { press };
export function act(t) {
  if (near) ask(t ?? near.t);
}
/** On my bicycle, or off it: the page hears of it, whoever decided. */
export function ride(yes) {
  const was = !!world.me?.bike;
  if (yes && world.me?.job) getUp(world.me);
  const is = mountBike(yes);
  if (is != was) on.onRide?.(is);
}
/** What I answer to who is speaking to me (onTalk). */
export const answer = (c) => void (answerPond(c) || answerBand(c) || answerRoom(c) || answerProfessor(c));
export const zoom = (k) => pull(target.d * k);
/** Where all four walls stand, and step aside for whoever looks from behind them. */
const turnsFree = () => world.scene.t == "village" || world.scene.t == "train" || world.scene.t == "agora" || !!world.stage.eye;
export const turnView = (a) => (target.a = turnsFree() ? target.a + a : clamp(target.a + a, 0.1, 1.47));
/** What was just written in the grimoire goes into the fire, and nowhere else. */
export const burn = burnPaper;
/** What a panel covers, in pixels from the right and from the bottom. */
export function setInset(right, bottom) {
  const framed = world.me && !stopped && isFit();
  world.inset = [right / 2, bottom / 2];
  if (framed && !aloft()) fit();
}
/** What the others really say, and me: by member. It stays over their head as long as it is there. */
export function voices(all, asides = {}) {
  world.voices = all;
  world.asides = asides;
  world.people.forEach(voiced);
}
/** A pipe of the organ sounds, or stops: it shows, for whoever is in front of it. */
export const pipe = (n, yes) => void (inLibrary() && books.pipe(n, yes));
// ───────── The little train of the station ─────────

lendTrain({
  go,
  ride: (yes) => ride(yes),
  discard,
  lit: () => air().lit,
  holding: () => pointers.size > 0 || looking(),
  /** Into the dark, and out of it. */
  dim(f) {
    canvas.style.transition = still ? "" : "opacity 0.3s";
    canvas.style.opacity = 0;
    setTimeout(
      () => {
        if (!stopped) f();
        canvas.style.opacity = "";
      },
      still ? 0 : 310,
    );
  },
});
/** What the club says of the little train; `at`: when it leaves, for Date.now(). */
export const train = (told) => hearTrain(told && { ...told, at: told.at - Date.now() + now() });
export { trainSound } from "./train";

/** Where the others are now, by member; null: they have left the village. `all`: nobody else is in it. */
export function spots(list, all) {
  const doors = hearSpots(list, all);
  if (all) sayAgain();
  if (!doors || !world.me || stopped || world.scene.t == "band" || busyParty()) return;
  nameAgora();
  comeAndGo();
}
/** Coming to the end of her corridor, one looks up at the last frame and its ovals; walking away, straight ahead again. */
let gaze = false;
function gazeUp() {
  const { scene, me } = world,
    there = scene.t == "musee" && scene.i == CORRIDOR,
    up = there && me.y < (gaze ? 9 : 7.6);
  if (up == gaze) return;
  gaze = up;
  if (up) Object.assign(target, { a: 0, p: 0.16, u: 2.2 });
  else if (there) Object.assign(target, { p: 0.42, u: 0 });
}
/** What hangs in the corridor of the wing of Sekhmet: the women of its last frame, by id, and the pictures of the year once unveiled. */
export function corridor(women, unveiled) {
  const { corridor: c } = world;
  if (JSON.stringify([women, unveiled]) == JSON.stringify([c.women, c.unveiled])) return;
  world.corridor = { women, unveiled, shown: women.includes(c.shown) ? c.shown : (women[Math.floor(Math.random() * women.length)] ?? null) };
  if (rehang() && !stopped) build();
}
/** This one, large, in the last frame. */
export function showWoman(id) {
  world.corridor.shown = id;
  if (world.scene.t == "musee" && world.scene.i == CORRIDOR) world.stage.last.show(world.corridor.women.indexOf(id));
}
export const shownWoman = () => world.corridor.shown;
/** Straight in front of the last veil of the corridor. */
export function toCorridor() {
  const { side, y } = spotOf(PICTURES.length);
  go({ t: "musee", i: CORRIDOR }, [Math.floor(LONG.w / 2 + side * 2), Math.floor(y)]);
}
/** Is there a bottle on the pond that I haven't read? */
export const bottles = (waiting) => (world.bottles = waiting);
/** The one I have just read goes back to the water. */
export const giveBack = throwBack;
/** What floats on the water of the Source. */
export function lights(list) {
  if (JSON.stringify(list) == JSON.stringify(world.lights)) return;
  world.lights = list;
  if (stopped || world.scene.t != "musee" || world.scene.i != SPRING) return;
  world.stage.acts = world.stage.acts.filter((a) => !a.all).concat(atTheWater());
}
/** What is planted in the ring of the temple. */
export function banners(list) {
  if (JSON.stringify(list) == JSON.stringify(world.banners)) return;
  world.banners = list;
  if (!stopped && world.scene.t == "musee" && world.scene.i == TEMPLE) build();
}
/** Is this villager on my screen? Otherwise what they tell me must reach me another way. */
export function sees(id) {
  const q = world.cast.find((z) => z.id == id);
  if (!q?.g || stopped) return false;
  project(v3.set(q.x + 0.5, 1.5, q.y + 0.5));
  return v3.z < 1 && Math.abs(v3.x) < 0.94 && Math.abs(v3.y) < 0.9;
}
export const danceNow = (all) =>
  world.cast.filter((q) => !q.dog && (all || q == world.me)).forEach((q, i) => setTimeout(() => dance(q, 6000), i * 150));
/** One of the surprises, at once: for who wants to see them all. */
const SURPRISES = {
  dindon: runTurkey,
  minuit: strikeMidnight,
  avril: () => (turnOver(true), comeApart()),
  etoile: () => trySky("voeu", 12_000),
  arc: () => trySky("arc", 60_000),
  aurore: () => trySky("aurore", 60_000),
  danse: everyoneDances,
  concert() {
    tryConcert();
    const { x, y } = parkAt(world.park);
    Object.assign(world.me, { x: x + 4, y: y + 6, path: null });
    Object.assign(target, { a: 0.6, d: 11, p: 0.36, follow: true });
  },
};
export const surprise = (name) => SURPRISES[name]?.();

/** New Year's Eve (engine/party.js): goes to the Agora, where the whole club is; null: it's over. */
export function party(night) {
  if (!night) {
    const was = partying();
    endParty();
    if (was && !stopped && world.scene.t == "agora") go({ t: "agora" });
    return;
  }
  startParty(night, { most: coarse || pace.level > 1 ? 20 : 40, rich: pace.level < 2 && !coarse });
  go({ t: "agora" });
  on.onScene?.({ t: "agora", home: null, part: null });
}
export { partySound } from "./party";
/** Someone threw confetti from their own phone. */
export const confetti = (id) => partyThrow(world.people.find((p) => p.id == id));

/** The village comes out of the ground under a camera that swoops down on it. For the first time one sees it. */
export function reveal() {
  go({ t: "village" }, undefined, true);
  if (still) return;
  lookAt(21, 24, isPhone() ? 112 : 78);
  target.p = 0.42;
  snap();
  Object.assign(view, { d: target.d * 1.7, a: target.a - 2.4, p: 1.05 });
  popping = now();
  comeApart();
  slowUntil = popping + 4300;
}

let start = 0;
try {
  start = Math.max(0, (Number(localStorage.getItem(QUALITY_KEY)) || 0) - 1);
} catch {}
setLevel(SOFT ? 4 : start);
export { portraitOf } from "./wing";
