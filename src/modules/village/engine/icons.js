/** What an arcade cabinet's screen shows. */
const ICONS = {
  serpent: "🐍",
  dindon: "🦃",
  shoot: "📸",
  glouton: "🍿",
  pigeon: "🐦",
  hopital: "🩺",
  demenagement: "🧾",
  buffet: "🍽️",
  demineur: "🌱",
  "beat-your-dindon": "🏎️",
  antenne: "📺",
  "saute-nuages": "☁️",
  "casse-briques": "🧱",
  2048: "🔢",
};
export const gameIcon = (id) => ICONS[id] ?? "🕹️";
