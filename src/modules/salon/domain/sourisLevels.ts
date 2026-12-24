import type { Block, Layout } from "./souris";

/**
 * The sixty levels of La souris, from the easiest to the most twisted. Each one is a board written block by block
 * (h or v for the way it slides, its length, its row and its column; the first is the mouse) and was picked, among
 * thousands of random boards, for the number of slides it takes to free the mouse: the number written after it.
 * Every level is checked solvable, with exactly that number of slides, in sourisLevels.test.ts.
 */
const CODES = [
  "h220 h201 v322 v200 v233 h351 v213 v235", // 4
  "h221 h352 h211 v303 v305 h342", // 5
  "h221 h352 h211 v313 v305 h342", // 5
  "h221 v215 v210 v204 v230 v303 h251 h342", // 6
  "h221 v215 v210 v204 v240 v303 h251 h342", // 6
  "h221 v210 v204 v240 v303 h252 h342", // 6
  "h220 h230 v241 h210 v305 v304 h342", // 7
  "h220 h230 v241 h210 v305 v314 h342", // 7
  "h220 h342 v225 h230 v205 v312 h251", // 8
  "h220 h342 v225 h230 v205 v312 h252", // 8
  "h220 h341 v225 h230 v205 v312 h252", // 8
  "h220 h341 v235 h230 v215 v302 h254", // 9
  "h220 h341 v235 h230 v205 v302 h254 v213", // 9
  "h220 h342 v235 h251 v205 v302 h253 v213", // 10
  "h220 h342 v235 h251 v205 v312 h253 v213", // 10
  "h220 h342 v245 h251 v205 v312 h253 v213", // 10
  "h220 h243 v204 v232 v224 v241 v245 v202 h230", // 11
  "h220 v305 h341 v204 h231 h352 v302 h333", // 11
  "h220 v305 h341 v204 h231 h351 v302 h333", // 11
  "h220 h203 h352 v335 v302 v231 v215 v213 h242", // 12
  "h220 h351 v335 v322 h233 h201 v244", // 12
  "h220 v303 h340 v224 h251 h211 v222 v325 h300 v205", // 12
  "h220 h252 h230 v233 v241 v304 v302", // 13
  "h220 h252 h231 v233 v241 v304 v302", // 13
  "h220 h252 h231 v223 v241 v304 v302", // 13
  "h220 h254 h230 v205 v241 v314 v322 v233", // 14
  "h220 h254 h230 v215 v241 v314 v312", // 14
  "h220 h253 h230 v215 v241 v314 v312", // 14
  "h220 v315 v324 v241 v312 h252 h230", // 15
  "h220 v315 v334 v241 v312 h252 h230", // 15
  "h220 v212 v232 v244 v224 h202 h252 v200 v225 h230 v223", // 15
  "h220 v215 h300 v213 v240 v235 h331 v212 h204 h242", // 16
  "h220 v215 h300 v213 v240 v235 h332 v212 h204 h242", // 16
  "h220 v215 h300 v213 v230 v235 h332 v212 h204 h242", // 16
  "h220 h231 v214 h340 v234 v212 v323 v200 h204 v325 h253", // 17
  "h220 h231 v214 h340 v234 v212 v323 v200 h203 v325 h253", // 17
  "h220 v215 h301 v213 v230 v235 h332 v212 h204 h242", // 17
  "h220 v215 h301 v213 v240 v235 h332 v212 h204 h242", // 17
  "h220 v303 v241 h230 h252 v312 v305 h243", // 18
  "h220 v303 v241 h230 h252 v312 v315 h244", // 18
  "h220 v303 v241 h230 h252 v312 v305 h242", // 18
  "h220 v302 v201 v240 v243 v213 h241 h204 v335 h233", // 19
  "h220 v302 v201 v230 v243 v213 h241 h204 v335 h233", // 19
  "h220 v213 v240 v302 h241 v325 v243 h200 h233 h251", // 19
  "h220 v302 v201 v230 v243 v213 h241 h203 v335 h232", // 20
  "h220 v302 v201 v240 v243 v213 h241 h203 v335 h232", // 20
  "h220 v313 v241 h230 h252 v312 v315 h243", // 20
  "h220 v313 v241 h230 h252 v312 v315 h242", // 20
  "h221 v314 h232 h352 v245 v241 h230 v210 h204 v202", // 21
  "h221 v314 h232 h352 v235 v241 h230 v210 h204 v202", // 21
  "h220 h340 h251 v333 h300 v205 h234 v222 h312 v245", // 22
  "h220 h340 h253 v323 h302 v205 h234 v222 h312 v245", // 23
  "h220 h340 h253 v323 h301 v205 h234 v222 h312 v245", // 23
  "h220 h340 h253 v323 h301 v205 h234 v222 h311 v245", // 23
  "h220 h340 h252 v323 h302 v205 h234 v222 h312 v245", // 23
  "h220 h340 h251 v323 h302 v205 h234 v222 h312 v245", // 23
  "h220 h340 h251 v323 h300 v215 h234 v222 h312 v245", // 23
  "h220 h340 h251 v333 h300 v215 h234 v222 h312 v245", // 23
  "h220 h340 h253 v323 h302 v215 h234 v222 h312 v245", // 24
  "h220 h340 h253 v323 h301 v215 h234 v222 h312 v245", // 24
] as const;

export const LEVEL_COUNT = CODES.length;

/** The board of a level (1 to 60), decoded; a number out of range gives the nearest level. */
export function levelLayout(level: number): Layout {
  const code = CODES[Math.min(Math.max(Math.trunc(level), 1), CODES.length) - 1]!;
  return code.split(" ").map((w): Block => ({ h: w[0] === "h", len: Number(w[1]), r: Number(w[2]), c: Number(w[3]) }));
}

/** The fewest slides each level asks for. */
export const LEVEL_MOVES = [4,5,5,6,6,6,7,7,8,8,8,9,9,10,10,10,11,11,11,12,12,12,13,13,13,14,14,14,15,15,15,16,16,16,17,17,17,17,18,18,18,19,19,19,20,20,20,20,21,21,22,23,23,23,23,23,23,23,24,24] as const;
