import type { Opened, Scene, VillageWorld } from "../types";

export interface Listeners {
  /** What can be done where I stand (« Entrer chez Léa »), or null. */
  onNear?(label: string | null): void;
  onOpen?(what: Opened): void;
  onScene?(scene: { t: Scene; home: string | null }): void;
  /** The band was touched: on someone's doorstep, their home. */
  onEnter?(home: string | null): void;
}
export function update(world: VillageWorld): void;
export function mount(element: HTMLElement, scene: Scene, homeId: string | null, listeners: Listeners, asReveal?: boolean): void;
export function unmount(element: HTMLElement): void;
export function pause(yes: boolean): void;
export function setRhythm(ms: number): void;
export function onceShown(f: () => void): void;
export function goTo(scene: Scene, homeId?: string | null): void;
export function act(): void;
export function zoom(k: number): void;
export function turnView(a: number): void;
export function setInset(right: number, bottom: number): void;
export function speak(text: string): void;
export function danceNow(everyone?: boolean): void;
export function reveal(): void;
