"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/core/auth/config";
import { getSession } from "@/core/auth/session";
import { saveAvatar } from "@/core/storage/avatar";
import { isParent } from "@/modules/children/data";
import { mayVisit, museumVisitor, villageMode } from "./data/access";
import { isBuilder, mayEnter } from "./data/builder";
import { answerBottle, fishBottle, readAnswers, rewriteBottle, takeBottle, throwBottle } from "./data/bottles";
import { freeGoat, keepGoat, pickBed, sow, unsow, waterBed } from "./data/commons";
import { founders, writeMotto } from "./data/founders";
import { breakGnome, saveGnome } from "./data/gnomes";
import { putUnder, suggest, takeDownWoman, takeFromUnder, unsuggest } from "./data/corridor";
import type { Moment } from "./domain/pictures";
import { eraseWord, relabel, takeDown, wordsUnder, writeWord, type Label, type WordUnder } from "./data/museum";
import { allow } from "@/core/net/rateLimit";
import { banners, foldBanner, plantBanner, type Banner } from "./data/circle";
import { layLight, lights, putOutLight, rewriteLight, type Light } from "./data/lights";
import { addNote, editNote, notesOf, removeNote } from "./data/notes";
import { homeOf, progressOf } from "./data/prizes";
import { waterPlant } from "./data/plants";
import { buildSnowman, keepSouvenir } from "./data/souvenirs";
import { getOff, getOn, trainFor, type Boarded } from "./data/train";
import { waveTo, type Waved } from "./data/waves";
import { keepWood, markDiscovered, openChest, raiseHouse, saveBedtime, saveChildLook, saveLook, saveOwnHouse } from "./data/village";
import { readBedtime, type Bedtime } from "./domain/bedtime";
import { isSide } from "./domain/grove";
import { mayBe, readLook, type Look } from "./domain/look";
import { isKind, type KindKey } from "./domain/garden";
import { readGoat, type GoatLook } from "./domain/goats";
import type { Progress } from "./domain/prizes";
import type { Train } from "./domain/train";
import type { Note } from "./types";

async function villager() {
  const session = await getSession();
  if (!session || !(await mayVisit(session.member))) throw new Error("Le village n'est pas ouvert.");
  return session;
}

/** They've seen the village come out of the ground: from now on, the band. */
export async function discoverVillageAction(): Promise<void> {
  const { member } = await villager();
  // An admin trying it before the others will discover it again with them.
  if ((await villageMode()) === "open") await markDiscovered(member.id);
}

/** My house appears on the plot I have chosen, or moves there; « taken » when someone was quicker. */
export async function raiseHouseAction(plot?: number, move?: boolean): Promise<"up" | "taken"> {
  return raiseHouse((await villager()).member.id, typeof plot === "number" ? plot : undefined, move === true);
}

/** The plot beside my house becomes our wood, or is given back (null). */
export async function keepWoodAction(side: string | null): Promise<"done" | "taken" | "no"> {
  const { member } = await villager();
  if ((side !== null && !isSide(side)) || !(await isBuilder(member.id))) return "no";
  return keepWood(member.id, side);
}

/** On the little train, in the first free seat; what the train has become comes back at once. */
export async function boardTrainAction(): Promise<{ how: Boarded; train: Train | null; me: string }> {
  const { member, user } = await villager();
  const how = getOn({ id: member.id, name: user.name, shown: member.showPresence });
  return { how, train: trainFor(member.id), me: member.id };
}
export async function leaveTrainAction(): Promise<Train | null> {
  const { member } = await villager();
  getOff(member.id);
  return trainFor(member.id);
}

/** « Coucou ! » to someone, wherever they are in the club. */
export async function waveAction(to: string, reply = false, portrait: string | null = null): Promise<Waved> {
  const { member, user } = await villager();
  return waveTo({ id: member.id, name: user.name, image: user.image ?? null }, String(to), reply === true, typeof portrait === "string" ? portrait : null);
}

export async function saveLookAction(look: Look): Promise<void> {
  const me = (await villager()).member.id;
  const wanted = readLook(look);
  if (!mayBe(wanted.es, (await founders()).find((f) => f.id === me)?.totem)) throw new Error("Cet avatar est celui d'un membre fondateur.");
  await saveLook(me, wanted);
}

export async function saveChildLookAction(childId: string, look: Look): Promise<void> {
  const { member } = await villager();
  if (!(await isParent(childId, member.id))) throw new Error("Seuls ses parents peuvent l'habiller.");
  const wanted = readLook(look);
  if (!mayBe(wanted.es, null)) throw new Error("Cet avatar est celui d'un membre fondateur.");
  await saveChildLook(childId, wanted);
}

/** When a child goes to bed at the village; none: they live as their house does. */
export async function saveBedtimeAction(childId: string, bedtime: Bedtime | null): Promise<void> {
  const { member } = await villager();
  if (!(await isParent(childId, member.id))) throw new Error("Seuls ses parents peuvent le coucher.");
  await saveBedtime(childId, readBedtime(bedtime));
}

/** A house to oneself, or back under the household's roof. */
export async function chooseHouseAction(own: boolean): Promise<void> {
  await saveOwnHouse((await villager()).member.id, own === true);
}

/** The chest at my door. */
export async function openChestAction(id: string): Promise<boolean> {
  const { member } = await villager();
  return typeof id === "string" && openChest(member.id, id);
}

/** The cork board of a home: anyone in the village reads it and pins a word there. */
export async function notesAction(homeId: string): Promise<Note[]> {
  const { member } = await villager();
  return typeof homeId === "string" ? notesOf(homeId, member.id, member.role === "admin") : [];
}
/** Pins a word, or changes one of mine (`id`). False when it can't be. */
export async function writeNoteAction(homeId: string, text: string, color: number, id?: string): Promise<boolean> {
  const { member, user } = await villager();
  if (typeof homeId !== "string" || typeof text !== "string") return false;
  return id ? editNote(id, member.id, text, color) : addNote(homeId, { id: member.id, name: user.name }, text, color);
}
export async function removeNoteAction(id: string): Promise<void> {
  const { member } = await villager();
  if (typeof id === "string") await removeNote(id, member.id, member.role === "admin");
}

/** The bottles of the pond. */
export async function readAnswersAction(): Promise<void> {
  await readAnswers((await villager()).member.id);
}
export async function throwBottleAction(text: string, signed: boolean): Promise<"thrown" | "full" | "no"> {
  return throwBottle((await villager()).member.id, text, signed);
}
export async function rewriteBottleAction(id: string, text: string, signed: boolean): Promise<boolean> {
  return rewriteBottle(String(id), (await villager()).member.id, text, signed);
}
export async function takeBottleAction(id: string): Promise<boolean> {
  const { member } = await villager();
  return takeBottle(String(id), { id: member.id, admin: member.role === "admin" });
}
export async function fishBottleAction(): Promise<string | null> {
  return fishBottle((await villager()).member.id);
}
export async function answerBottleAction(id: string, text: string): Promise<boolean> {
  const { member, user } = await villager();
  return answerBottle(String(id), { id: member.id, name: user.name }, text);
}

/** The ring: who challenges whom, for everybody to see. */
export async function bannersAction(): Promise<Banner[]> {
  return (await museumVisitor()) ? banners() : [];
}
export async function plantBannerAction(guestId: string, game: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const { member } = await villager();
  if (!allow(`duel-challenge:${member.id}`, 20, 60 * 60_000)) return { ok: false, message: "Doucement : réessaie dans un moment." };
  const done = await plantBanner(member.id, String(guestId), String(game));
  return done.ok ? { ok: true } : done;
}
export async function foldBannerAction(id: string): Promise<boolean> {
  return foldBanner((await villager()).member.id, String(id));
}

/** The lights of the Source. */
export async function lightsAction(): Promise<Light[]> {
  const me = await museumVisitor();
  return me ? lights(me) : [];
}
export async function layLightAction(to: string | null, text: string): Promise<"laid" | "full" | "no"> {
  const { member, user } = await villager();
  return layLight({ id: member.id, name: user.name }, to, text);
}
export async function rewriteLightAction(id: string, text: string): Promise<boolean> {
  return rewriteLight(String(id), (await villager()).member.id, text);
}
export async function putOutLightAction(id: string): Promise<boolean> {
  const me = await museumVisitor();
  return !!me && putOutLight(String(id), me);
}

/** Something for my album. */
export async function keepSouvenirAction(k: string): Promise<boolean> {
  const { member } = await villager();
  return typeof k === "string" && keepSouvenir(member.id, k);
}
/** The next part of today's snowman; who has put what, in order. */
export async function snowmanAction(step: number): Promise<string[]> {
  return buildSnowman((await villager()).member.id, Number(step));
}

/** Some water for a plant, at home or at a neighbour's. */
export async function waterAction(homeId: string, plant: string): Promise<void> {
  await villager();
  if (typeof homeId === "string" && typeof plant === "string") await waterPlant(homeId, plant);
}

/** How far my home is on what can be won for it. */
export async function prizesAction(): Promise<Progress> {
  const { member } = await villager();
  return progressOf((await homeOf(member.id))?.members ?? [member.id]);
}

const PNG = "data:image/png;base64,";

/** The villager's portrait, drawn by the browser, as the member's photo everywhere in the club. */
export async function useLookAsPhotoAction(picture: string): Promise<void> {
  const { member } = await villager();
  if (typeof picture !== "string" || !picture.startsWith(PNG) || picture.length > 1_500_000) throw new Error("Cette image n'est pas lisible.");
  const url = await saveAvatar(member.id, Buffer.from(picture.slice(PNG.length), "base64"));
  await auth.api.updateUser({ body: { image: url }, headers: await headers() });
  revalidatePath("/", "layout");
}

// ───────── The museum. Hanging something goes through /api/village/musee: it is a file. ─────────

async function visitor() {
  const me = await museumVisitor();
  if (!me) throw new Error("Le village n'est pas ouvert.");
  return me;
}
export async function relabelWorkAction(id: string, label: Label): Promise<boolean> {
  return relabel(await visitor(), String(id), { title: String(label.title), by: String(label.by), day: String(label.day), place: String(label.place) });
}
export async function takeDownWorkAction(id: string): Promise<boolean> {
  return takeDown(await visitor(), String(id));
}
export async function museumWordsAction(work: string): Promise<WordUnder[]> {
  return wordsUnder(await visitor(), String(work));
}
export async function writeMuseumWordAction(work: string, text: string, word?: string): Promise<boolean> {
  return writeWord(await visitor(), String(work), String(text), word === undefined ? undefined : String(word));
}
export async function eraseMuseumWordAction(id: string): Promise<boolean> {
  return eraseWord(await visitor(), String(id));
}
// The corridor of the wing of Sekhmet. A photo goes through /api/village/aile: it is a file.
export async function takeDownWomanAction(id: string): Promise<boolean> {
  return takeDownWoman(await visitor(), String(id));
}
export async function suggestMomentAction(m: Moment, id?: string): Promise<"ok" | "full" | "no"> {
  return suggest(await visitor(), m, id === undefined ? undefined : String(id));
}
export async function unsuggestMomentAction(id: string): Promise<boolean> {
  return unsuggest(await visitor(), String(id));
}
export async function putUnderVeilAction(place: number, m: Moment, keepPicture: boolean): Promise<boolean> {
  return putUnder(await visitor(), Number(place), m, keepPicture === true);
}
export async function clearVeilAction(place: number): Promise<boolean> {
  return takeFromUnder(await visitor(), Number(place));
}
/** The motto under my own portrait, in the founders' wing. */
export async function writeMottoAction(text: string): Promise<boolean> {
  return writeMotto((await visitor()).id, String(text));
}

// ───────── The garden gnomes ─────────

/** Out of the kiln, or painted again (`id`): its id, or null when it couldn't be. */
export async function saveGnomeAction(name: string, code: string, id?: string): Promise<string | null> {
  return saveGnome((await villager()).member.id, name, code, id);
}
export async function breakGnomeAction(id: string): Promise<void> {
  await breakGnome((await villager()).member.id, id);
}

// ───────── The meadow and the garden ─────────

/** Me, if they are open to me. */
async function gardener(): Promise<string> {
  const { member } = await villager();
  if (!(await mayEnter("communs", member.id))) throw new Error("Ce n'est pas encore ouvert.");
  return member.id;
}
/** My goat, new or changed; `id`: one that is waiting for a friend. */
export async function keepGoatAction(name: string, look: GoatLook, id?: string): Promise<boolean> {
  return keepGoat(await gardener(), name, readGoat(look), typeof id === "string" ? id : null);
}
export async function freeGoatAction(): Promise<void> {
  await freeGoat(await gardener());
}
/** What one does to a bed. False: someone was quicker, or it isn't ripe. */
export async function gardenAction(bed: number, what: "arroser" | "cueillir" | "retirer"): Promise<boolean> {
  const me = await gardener();
  if (!Number.isInteger(bed)) return false;
  return what === "arroser" ? waterBed(me, bed) : what === "cueillir" ? pickBed(me, bed) : what === "retirer" ? unsow(me, bed) : false;
}
export async function sowAction(bed: number, kind: KindKey): Promise<boolean> {
  const me = await gardener();
  return Number.isInteger(bed) && isKind(kind) && sow(me, bed, kind);
}
