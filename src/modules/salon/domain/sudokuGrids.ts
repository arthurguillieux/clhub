/**
 * The grids of the sudoku: thirty per level, each written as [seed, clues it is stripped to]. They were picked, among a few
 * thousand, for what they ask of the player, and put in order from the gentlest to the most demanding of their level:
 *  - Facile: only « this cell can take one digit »; the number of clues goes down from 41 to 30.
 *  - Moyen: needs also « this digit has one cell left » (a few times, then up to some fifty).
 *  - Difficile: the singles are not enough (a dozen to some fifty cells stay stuck after them).
 * The grid of a seed never changes: sudoku.test.ts checks that each one has one solution, the right kind, and is not twice in the list.
 */
export const GRIDS_PER_LEVEL = 30;

export const SUDOKU_GRIDS: [number, number][][] = [
  // Facile
  [
    [408924, 41], // 41 indices
    [410071, 41], // 41 indices
    [411218, 41], // 41 indices
    [399633, 40], // 40 indices
    [400780, 40], // 40 indices
    [389164, 39], // 39 indices
    [390311, 39], // 39 indices
    [391458, 39], // 39 indices
    [379873, 38], // 38 indices
    [381020, 38], // 38 indices
    [369404, 37], // 37 indices
    [370551, 37], // 37 indices
    [371698, 37], // 37 indices
    [360113, 36], // 36 indices
    [361260, 36], // 36 indices
    [349644, 35], // 35 indices
    [350791, 35], // 35 indices
    [339206, 34], // 34 indices
    [340353, 34], // 34 indices
    [341500, 34], // 34 indices
    [329884, 33], // 33 indices
    [331031, 33], // 33 indices
    [319446, 32], // 32 indices
    [320593, 32], // 32 indices
    [321740, 32], // 32 indices
    [310124, 31], // 31 indices
    [311271, 31], // 31 indices
    [299686, 30], // 30 indices
    [300833, 30], // 30 indices
    [301980, 30], // 30 indices
  ],
  // Moyen
  [
    [1239386, 24], // 2 seuls-endroits, 25 indices
    [1262091, 26], // 8 seuls-endroits, 26 indices
    [1311491, 31], // 10 seuls-endroits, 31 indices
    [1290460, 29], // 11 seuls-endroits, 29 indices
    [1321278, 32], // 12 seuls-endroits, 32 indices
    [1309507, 31], // 13 seuls-endroits, 31 indices
    [1321588, 32], // 14 seuls-endroits, 32 indices
    [1260107, 26], // 14 seuls-endroits, 26 indices
    [1291266, 29], // 15 seuls-endroits, 29 indices
    [1241835, 24], // 15 seuls-endroits, 24 indices
    [1250599, 25], // 16 seuls-endroits, 25 indices
    [1270917, 27], // 17 seuls-endroits, 27 indices
    [1290894, 29], // 18 seuls-endroits, 29 indices
    [1240316, 24], // 18 seuls-endroits, 24 indices
    [1261998, 26], // 19 seuls-endroits, 26 indices
    [1280890, 28], // 20 seuls-endroits, 28 indices
    [1290677, 29], // 21 seuls-endroits, 29 indices
    [1279588, 28], // 22 seuls-endroits, 28 indices
    [1300650, 30], // 23 seuls-endroits, 30 indices
    [1320379, 32], // 24 seuls-endroits, 32 indices
    [1341224, 34], // 25 seuls-endroits, 34 indices
    [1240347, 24], // 25 seuls-endroits, 24 indices
    [1310468, 31], // 27 seuls-endroits, 31 indices
    [1241680, 24], // 27 seuls-endroits, 25 indices
    [1331406, 33], // 29 seuls-endroits, 33 indices
    [1290150, 29], // 30 seuls-endroits, 29 indices
    [1279309, 28], // 32 seuls-endroits, 28 indices
    [1279712, 28], // 34 seuls-endroits, 28 indices
    [1261843, 26], // 37 seuls-endroits, 26 indices
    [1241432, 24], // 52 seuls-endroits, 24 indices
  ],
  // Difficile
  [
    [2270920, 27], // 13 bloquées, 27 indices
    [2250478, 25], // 20 bloquées, 27 indices
    [2221675, 22], // 24 bloquées, 23 indices
    [2250354, 25], // 26 bloquées, 25 indices
    [2240598, 24], // 28 bloquées, 25 indices
    [2299661, 30], // 31 bloquées, 30 indices
    [2279281, 28], // 32 bloquées, 28 indices
    [2261660, 26], // 33 bloquées, 26 indices
    [2241559, 24], // 34 bloquées, 24 indices
    [2229757, 23], // 35 bloquées, 26 indices
    [2211981, 21], // 36 bloquées, 26 indices
    [2241094, 24], // 37 bloquées, 24 indices
    [2260451, 26], // 38 bloquées, 26 indices
    [2231648, 23], // 38 bloquées, 24 indices
    [2259924, 26], // 39 bloquées, 26 indices
    [2209687, 21], // 40 bloquées, 27 indices
    [2221179, 22], // 40 bloquées, 25 indices
    [2241466, 24], // 41 bloquées, 25 indices
    [2249393, 25], // 42 bloquées, 25 indices
    [2251904, 25], // 43 bloquées, 25 indices
    [2261598, 26], // 44 bloquées, 26 indices
    [2219753, 22], // 44 bloquées, 24 indices
    [2250943, 25], // 45 bloquées, 25 indices
    [2221923, 22], // 46 bloquées, 24 indices
    [2230532, 23], // 47 bloquées, 24 indices
    [2259428, 26], // 49 bloquées, 26 indices
    [2259676, 26], // 50 bloquées, 26 indices
    [2262094, 26], // 51 bloquées, 26 indices
    [2221210, 22], // 52 bloquées, 24 indices
    [2230966, 23], // 55 bloquées, 24 indices
  ],
];
