import type { View } from "../domain/view";
import type { Said } from "../domain/round";
import type { Seat, Terrain } from "../domain/wire";

export const TEAM: string[];
export interface Stage {
  /** Another round, or another ground. */
  set(view: View, terrain: Terrain, seats: Seat[]): void;
  /** Splashes and splinters. */
  hear(e: Said): void;
  draw(t: number, dt: number): void;
  resize(): void;
  dispose(): void;
}
export function createStage(host: HTMLElement, options: { still: boolean; touch: boolean }): Stage;
