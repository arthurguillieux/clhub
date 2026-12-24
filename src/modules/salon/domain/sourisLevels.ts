import type { Block, Layout } from "./souris";

/**
 * The sixty levels of La souris, from the easiest to the most twisted. Each one is a board written block by block
 * (h or v for the way it slides, its length, its row and its column; the first is the mouse) and was picked, among
 * thousands of random boards, for the number of slides it takes to free the mouse: the number written after it.
 * Every level is checked solvable, with exactly that number of slides, in sourisLevels.test.ts.
 */
const CODES = [
  "h220 h331 v241 h203 v225 v205 h343 v202", // 3
  "h220 h311 v243 h204 h201 h232 v335 v334 v330 v241 v215", // 3
  "h220 h342 h230 v215 v245 h232 h212 v201 h251 v240 v200 h204", // 3
  "h220 v202 h244 v223 v241 v225 h203", // 3
  "h221 v240 h232 v231 h204 h211 v315 v324 h242", // 3
  "h221 h202 v232 v323 h212 h204 h253 v225 v220 v234 h200 v240", // 4
  "h220 h242 h233 h211 v204 v222 v215 h201", // 4
  "h221 h352 v325 h211 v224 v232 h303 h240 h250 v213", // 4
  "h221 v224 v225 v232 v204 v210 h251 v313 h230", // 4
  "h220 v243 h200 h251 h333 v330 v214 v215 h303", // 4
  "h220 v314 v242 v215 v241 v233 h254 h201 v200 h211 h230 h203", // 5
  "h221 v235 h254 v240 v201 h242 v314 v223 h330 v210 v241 v215", // 5
  "h221 v213 v201 h332 h303 h243 v220 h350", // 5
  "h221 v204 v233 v225 h244 v224 h254", // 5
  "h220 h210 h202 h230 v235 v222 h241 v224 v213 h254 v333", // 5
  "h221 h230 v223 h340 v243 h234 h312 h202 v200 v205", // 6
  "h220 h231 h253 v213 h310 h343 h250 v304 v315 h300", // 6
  "h220 h241 v215 h352 v235 v330 h302 v224 v212", // 6
  "h220 v224 h253 h312 v241 h201 v332 v225 v323 v245 v200 v240", // 6
  "h220 h200 h202 v313 v241 v315 v212 h253", // 6
  "h220 h240 v215 v303 h243 h204 h251 v302 v200", // 7
  "h220 v213 v240 h210 h242 v312 v325 h203 v244 h230", // 7
  "h220 h340 h211 h251 v225 h202 v224 v213 h232 h204 h244 h353", // 7
  "h220 h203 v240 h331 v225 h244 h241 v314 h201", // 7
  "h220 h210 h232 h301 v224 v205 h254 v243 v225 h244 h212", // 7
  "h221 h233 v210 h231 v203 v225 h204 v214 v330 h241 v245 h201", // 8
  "h221 v225 h233 v204 h253 h341 v303 h200 v320 v245 h250", // 8
  "h220 h203 h230 h232 h243 v245 v302 h351 v240 v201 v224 v205", // 8
  "h220 h302 h342 v325 h250 v212 v223 h253 h213 h210 h200 v230", // 8
  "h220 h250 h201 h243 h311 v245 h232 v304 v231 h234 v215", // 8
  "h221 v202 v224 h313 v201 v244 h250 v200 v325 h204", // 9
  "h221 h244 v220 h251 v304 v231 v303", // 9
  "h221 v215 v300 h351 h243 v224 v204 v245 v223 h201 v232", // 9
  "h221 h213 v224 h252 v315 v220 v202 v244 h241 h231", // 9
  "h220 v330 h210 v242 v213 h200 v305 h254 v333 h202", // 9
  "h220 v303 v242 v240 v224 v245 h243 v212 h231 h214 v241", // 10
  "h221 v220 h331 h210 h251 v225 h303 v234 v214 v202 v245", // 10
  "h221 v332 v210 v213 v243 h244 v305", // 10
  "h220 h253 v234 v225 v303 h330 h341 h210 v240 h251", // 10
  "h221 v323 h310 v204 v235 v240 v234 h352 h230 v241 h200", // 10
  "h221 v224 v210 h250 h343 v215 h202 v313 v242 h211", // 11
  "h220 h300 v203 h244 h233 v215 v214 v232 v212", // 11
  "h220 h254 h201 v222 h341 h303 h210 v325 v324 v213 v240 h230", // 11
  "h220 h243 v224 v202 v231 h214 v240 h303 v225 v222", // 11
  "h220 h231 h241 v212 v230 v214 h204 v201 v235 h250 v303 v244", // 11
  "h220 h353 v224 v205 v242 v231 h243 h202 h312 v222 h250", // 12
  "h220 v222 h250 v325 h301 v204 h353 h233 h243 v213 v242", // 12
  "h221 v241 v233 v210 h244 v213 v304 h330", // 12
  "h220 h332 h253 v200 h202 h243 v241 v235 v212 v242 v215 v204", // 12
  "h220 v200 v242 h231 v204 v233 h202 v234 v212 h250 v305", // 12
  "h220 v234 h202 v215 v222 h241 h212 v214 h351 v240 v201 h254", // 13
  "h220 v332 v314 v233 h244 v231 v215 h253 v213", // 13
  "h220 v202 v231 h254 v240 v315 h303 v213 h244 v242", // 13
  "h221 v230 v333 v242 h254 h201 v210 v305 h213 h244", // 13
  "h220 h313 h204 v233 h241 h352 h201 v234 v235 v312 v230 h250", // 13
  "h220 h202 h252 h232 v212 v205 h341 h244 h213 v200 v224 h250", // 14
  "h220 h342 h213 h302 h234 v330 v223 h252 v212 v245 v215 v241", // 14
  "h220 v223 h301 h250 v234 h352 h242 v222 v315 v230 h211 v214", // 14
  "h221 h253 v241 h300 v313 v315 v320 h244 v304", // 14
  "h220 v222 v314 h310 v223 v205 v230 h203 h243 h251 h300", // 14
] as const;

export const LEVEL_COUNT = CODES.length;

/** The board of a level (1 to 60), decoded; a number out of range gives the nearest level. */
export function levelLayout(level: number): Layout {
  const code = CODES[Math.min(Math.max(Math.trunc(level), 1), CODES.length) - 1]!;
  return code.split(" ").map((w): Block => ({ h: w[0] === "h", len: Number(w[1]), r: Number(w[2]), c: Number(w[3]) }));
}

/** The fewest slides each level asks for. */
export const LEVEL_MOVES = [3,3,3,3,3,4,4,4,4,4,5,5,5,5,5,6,6,6,6,6,7,7,7,7,7,8,8,8,8,8,9,9,9,9,9,10,10,10,10,10,11,11,11,11,11,12,12,12,12,12,13,13,13,13,13,14,14,14,14,14] as const;
