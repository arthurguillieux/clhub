/** When a child goes to bed at the village, and when they get up: two hours of the club's clock. Null: they live as their house does. */
export type Bedtime = [bed: number, up: number];
export const USUAL: Bedtime = [20, 7];

const isHour = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 24;
export function readBedtime(v: unknown): Bedtime | null {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const [bed, up] = v as unknown[];
  return isHour(bed) && isHour(up) && bed !== up ? [bed, up] : null;
}
/** The night goes over midnight, a nap doesn't. */
export const inBed = (b: Bedtime | null | undefined, hour: number): boolean => !!b && (b[0] > b[1] ? hour >= b[0] || hour < b[1] : hour >= b[0] && hour < b[1]);
export const hourNow = (now = new Date()): number => Number(now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).slice(0, 2));
