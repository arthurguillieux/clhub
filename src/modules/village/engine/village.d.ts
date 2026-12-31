import type { Cell, Line } from "../domain/house";
import type { Room } from "../domain/museum";
import type { Spot } from "../domain/spot";
import type { Face } from "../domain/paint";
import type { Opened, Scene, VillageWorld } from "../types";
import type { Words } from "../ui/Talk";
import type { Ride } from "../ui/trainStore";
import type { Beat, Run } from "../domain/tower";

/** What can be done here, the first one being Enter's. */
export type Near = { t: string; n: string }[] | null;

export interface Listeners {
  /** What can be done where I stand (« Entrer chez Léa »), or null. */
  onNear?(choices: Near): void;
  onOpen?(what: Opened): void;
  /** Touched elsewhere: what is open can close. Comes before what the touch itself opens. */
  onAway?(): void;
  onScene?(scene: { t: Scene; home: string | null; part: string | null }): void;
  /** The band was touched: on someone's doorstep, their home. */
  onEnter?(home: string | null): void;
  /** While decorating: chosen (« yard:3 », « it:5 », « house », « room:1 » or nothing); dropped there, in cells; an arrow; « + », a room here. */
  /** A finger stayed on this thing of mine: to be moved, once the page decorates. */
  onLift?(tag: string): void;
  onSelect?(tag: string | null): void;
  onDrop?(tag: string, x: number, y: number): void;
  onNudge?(dx: number, dy: number): void;
  onRoom?(x: number, y: number): void;
  /** Walls drawn, or gone over to be taken down. */
  onWalls?(lines: Line[], up: boolean): void;
  /** Gone over with the brush: cells of the floor, or walls, as `setPaint` said. */
  onPaint?(spots: Cell[] | Face[]): void;
  /** A finger leads my villager. */
  onLead?(): void;
  /** Something for the album (domain/souvenirs.ts). */
  onFind?(souvenir: string): void;
  /** The next part of the snowman, from 1 up. */
  onBuild?(step: number): void;
  /** A plant has just been watered (domain/plants.ts › plantsOf). */
  onWater?(home: string, plant: string): void;
  /** Done to a bed of the shared garden. */
  onGarden?(bed: number, what: "arroser" | "cueillir"): void;
  /** I have moved: for the others to see me there. */
  onSpot?(spot: Spot): void;
  /** Someone of the village speaks to me, until I answer (`answer`); null: they are done. */
  onTalk?(words: Words | null): void;
  /** In the tower, a foe was pointed at, or a door (its number). */
  onFoe?(id: string | number): void;
  /** « Monter dans le petit train », on its platform. */
  onBoard?(): void;
  /** A bottle hangs at the end of my line: whose, the page finds out, then `giveBack`. */
  onBottle?(): void;
  /** I sit down at the organ of the library, or get up from it. */
  onOrgan?(yes: boolean): void;
  /** I got on my bicycle, or off it. */
  onRide?(yes: boolean): void;
  /** The mouse leads the view, or has been given back. */
  onMouseLook?(yes: boolean): void;
}
export function update(world: VillageWorld): void;
export function mount(element: HTMLElement, scene: Scene, homeId: string | null, listeners: Listeners, asReveal?: boolean, back?: Spot | null): void;
export function unmount(element: HTMLElement): void;
export function pause(yes: boolean): void;
export function setRhythm(ms: number): void;
export function onceShown(f: () => void): void;
export function goTo(scene: Scene, homeId?: string | null): void;
/** On foot: out of here, along the paths, up to that door; through it unless `enters` is false. */
export function walkTo(scene: Scene, homeId?: string | null, enters?: boolean): void;
/** Where the others are now, by member; null: they have left the village. `all`: nobody else is in it. */
export function spots(list: Record<string, Spot | null>, all?: boolean): void;
/** What hangs in the museum, room by room. */
export function exhibit(rooms: Room[]): void;
/** The pictures of the last recos, on their table in the tea room. */
export function display(covers: string[]): void;
/** What was written in the grimoire goes into the fire: it leaves this page for nowhere. Resolves once it is ashes. */
export function burn(text: string): Promise<void>;
/** The plots I may choose from, by their number: they shine, and each can be touched. An empty list: no more. */
export function offer(plots: number[]): void;
/** In front of that plot. */
export function showPlot(plot: number): void;
/** Sparks gather over that plot, then `show` is called: whatever it puts there comes out of the ground. Resolves once it stands. */
export function conjure(plot: number, show: () => void): Promise<void>;
/** A copy of that founder's portrait, painted now if it wasn't yet. */
export function portraitOf(id: string): HTMLCanvasElement | null;
/** Goes in front of that frame; false: it hangs no more. */
export function showWork(id: string): boolean;
export function act(choice?: string): void;
/** On my bicycle, or off it: in the village, and for the admins only. */
export function ride(yes: boolean): void;
/** Where the little train is, who sits in it: my villager follows my seat, wherever they are. Null: it is at its platform. */
export function train(ride: Ride | null): void;
/** A pipe of the organ sounds, or stops: it glows for whoever is in front of it (60: the middle C). */
export function pipe(note: number, on: boolean): void;
/** Its whistle and its steam, for me alone. */
export function trainSound(yes: boolean): void;
/** The sword: a stroke at once; kept down then let go, all the way round. */
export function press(down: boolean): void;
export function answer(choice: string): void;
/** Into the tower, on the floor this climb has reached; `door`: which of its doors was chosen, on the floor below. */
export function climb(run: Run, door?: number | null): Promise<void>;
export function comeDown(): void;
/** Acts these moments one after the other; `seen` as each of them strikes. */
export function playBeats(beats: Beat[], seen: (beat: Beat) => void): Promise<void>;
/** Touched while they act: faster. */
export function hurry(): void;
/** The foe one is about to strike. */
export function aimAt(id: string | null): void;
/** What is to be held over the head of each foe. */
export function setCards(cards: Map<string, HTMLElement>): void;
export function zoom(k: number): void;
/** On a computer: the mouse leads the view, until Escape (Listeners › onMouseLook). */
export function look(yes: boolean): void;
export function turnView(a: number): void;
export function setInset(right: number, bottom: number): void;
/** Where I look from, in one word without a space: for « Signaler un défaut ici ». */
export function viewpoint(): string;
/** I am on the floor above of a house. */
export function isUp(): boolean;
/** `up`: on the floor above. */
export function setEdit(mode: "in" | "out" | null, up?: boolean): void;
export function setGrowing(yes: boolean): void;
export function setGrid(yes: boolean): void;
export function setWalling(yes: boolean): void;
/** What a finger paints inside, a whole room at a time or not, and the rank of the colour; null: nothing any more. */
export function setPaint(paint: { what: "floor" | "walls" | "windows"; whole: boolean; color: number } | null): void;
/** An arrow of the panel, as those of the keyboard: right, left, up, down as one sees it. */
export function nudge(way: "r" | "l" | "u" | "d"): void;
export function select(tag: string | null): void;
export function putBack(): void;
/** This element follows what is chosen, over it; null: no more. */
export function hang(element: HTMLElement | null): void;
export function spot(): [number, number];
/** By member, the line over their head; those who say nothing are left out. */
export function voices(all: Record<string, string>, asides?: Record<string, string>): void;
/** What hangs in the corridor of the wing of Sekhmet: the portraits of its last frame, by id, and the pictures of the year once unveiled. */
export function corridor(women: string[], unveiled: (import("../domain/pictures").Picture | null)[]): void;
/** That portrait, large, in the last frame; the one that is. */
export function showWoman(id: string): void;
export function shownWoman(): string | null;
/** Straight in front of a veil of the corridor. */
export function toCorridor(): void;
/** A bottle I haven't read floats on the pond. */
export function bottles(waiting: boolean): void;
/** What hangs at the end of my line goes back to the water. */
export function giveBack(): void;
/** The lights on the water of the Source, the oldest first. */
export function lights(list: { id: string }[]): void;
/** The challenges whose banners are up in the ring. */
export function banners(list: { id: string; host: { name: string }; guest: { name: string } }[]): void;
/** Is this villager on my screen right now? */
export function sees(id: string): boolean;
export function danceNow(everyone?: boolean): void;
/** One of the rare surprises, at once: dindon, minuit, avril, etoile, arc, aurore, danse. */
export function surprise(name: string): void;
export function reveal(): void;
/** New Year's Eve in the Agora. `left`: ms before midnight; `tv`: a whole room is watching. Null: it's over. */
export function party(night: { left: number; year: number; tv?: boolean; sound?: boolean } | null): void;
export function partySound(yes: boolean): void;
export function confetti(member: string): void;
/** « Coucou ! »: mine goes and waves at them; theirs waves at me. */
export function waveAt(member: string): void;
export function wavedBy(member: string): void;
/** The chest at my door: goes there, opens its lid, closes it when all is said. */
export function showChest(): void;
export function openChest(): void;
export function closeChest(): void;
