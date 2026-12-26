import type { DecorId } from "@/core/decor/decors";
import type { Season } from "../types";

/** The village follows the club's décor; without one, the time of year. `day` is YYYY-MM-DD. */
export function seasonOf(decor: DecorId | null, day: string): Season {
  const [m, d] = [Number(day.slice(5, 7)), Number(day.slice(8, 10))];
  if (decor === "noel") return (m === 12 && d >= 30) || (m === 1 && d === 1) ? "nye" : "noel";
  if (decor === "halloween") return "hall";
  return m >= 5 && m <= 9 ? "ete" : "janv";
}
