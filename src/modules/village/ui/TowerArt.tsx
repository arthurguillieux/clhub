import { BECOMES, WEAPONS, type CharmKey, type HeroKey, type Room, type WeaponKey } from "../domain/tower";

/** The small pictures of the tower: those of the game it comes from, and a few more. */
const ART = {
  epee: '<path d="M20 2h2v2L11 15l-2-2z" fill="#e3e9f3"/><path d="M20 2h2v2l-3 3z" fill="#fff"/><path d="M5 12l7 7-1.5 1.5-7-7z" fill="#c9973e"/><path d="M7 17l-4 4" stroke="#7a4a1f" stroke-width="3" stroke-linecap="round"/>',
  baton: '<path d="M5 21L15 9" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><path d="M17 2c3 3 4 5 2 8-1 2-5 2-6 0-1-3 2-4 4-8z" fill="#ff8a3d"/><circle cx="16.5" cy="8" r="2" fill="#ffd23f"/>',
  masse: '<path d="M5 21l8-8" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="8" r="6" fill="#ffd23f"/><path d="M16 4v8M12 8h8" stroke="#b07d12" stroke-width="2"/>',
  arc: '<path d="M5 3c10 2 16 8 16 16" fill="none" stroke="#b5793a" stroke-width="3" stroke-linecap="round"/><path d="M5 3l16 16" stroke="#eee" stroke-width="1"/><path d="M3 21l11-11" stroke="#ddd" stroke-width="1.5"/><path d="M14 10l-1 3 3-1z" fill="#ff5d73"/>',
  lasso: '<ellipse cx="14" cy="9" rx="7" ry="5" fill="none" stroke="#d9a35b" stroke-width="2.5"/><path d="M9 13c-2 3-5 4-6 8" fill="none" stroke="#d9a35b" stroke-width="2.5" stroke-linecap="round"/>',
  hache: '<path d="M6 21L17 6" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><path d="M13 3c4-1 8 2 8 7-3-1-5-2-7-5z" fill="#cfd6e2"/><path d="M13 3l1 2 7 5" stroke="#8b93a3" stroke-width="1" fill="none"/>',
  dague: '<path d="M19 3l2 2-8 8-2-2z" fill="#e3e9f3"/><path d="M8 12l4 4-1 1-4-4z" fill="#9b4fd6"/><path d="M8 16l-4 4" stroke="#5a3a1f" stroke-width="3" stroke-linecap="round"/>',
  grimoire: '<rect x="4" y="3" width="16" height="18" rx="2" fill="#6a3aa8"/><rect x="6" y="3" width="2" height="18" fill="#4b2a7a"/><circle cx="14" cy="12" r="4" fill="none" stroke="#45e0b8" stroke-width="1.6"/><path d="M14 8v8M10 12h8" stroke="#45e0b8" stroke-width="1.2"/>',
  armure: '<path d="M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z" fill="#8fb6ff"/><path d="M12 5l5 2v4c0 4-2.5 6-5 7.5z" fill="#c8dbff"/>',
  trefle: '<circle cx="9" cy="9" r="4" fill="#5cd06a"/><circle cx="15" cy="9" r="4" fill="#5cd06a"/><circle cx="9" cy="15" r="4" fill="#5cd06a"/><circle cx="15" cy="15" r="4" fill="#5cd06a"/><path d="M12 12l5 9" stroke="#2e7a3a" stroke-width="2"/>',
  coeur: '<path d="M12 21C5 16 2 12 2 8a5 5 0 0110-1 5 5 0 0110 1c0 4-3 8-10 13z" fill="#5b1630"/><path d="M6 6.5a2.5 2.5 0 013 .5" stroke="#ff5d73" stroke-width="1.6" fill="none"/>',
  anneau: '<circle cx="12" cy="14" r="6.5" fill="none" stroke="#ffcb52" stroke-width="3"/><path d="M9 5l3-3 3 3-3 3z" fill="#ff5d73"/>',
  couronne: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" fill="#ffcb52"/><rect x="5" y="17" width="14" height="3" fill="#e0a92e"/><circle cx="12" cy="13" r="1.6" fill="#45e0b8"/>',
  sablier: '<path d="M6 2h12M6 22h12" stroke="#c9973e" stroke-width="2.5"/><path d="M7 3h10c0 5-4 6-4 9s4 4 4 9H7c0-5 4-6 4-9S7 8 7 3z" fill="#bfe8ff" opacity=".8"/><path d="M9 20h6l-3-4z" fill="#ffcb52"/>',
  braise: '<path d="M12 2c3 4 6 7 6 12a6 6 0 01-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3 0-5 1-8z" fill="#ff8a3d"/><path d="M12 12c1.5 2 3 3 3 5a3 3 0 01-6 0c0-2 1.5-3 3-5z" fill="#ffd23f"/>',
  ecume: '<path d="M2 15c3-4 6-4 8 0s6 4 8 0 3-3 4-2v8H2z" fill="#3a83c0"/><path d="M12 2c3 4 4 6 4 8a4 4 0 01-8 0c0-2 1-4 4-8z" fill="#bfe4ff"/>',
  seve: '<path d="M4 20C4 9 11 4 21 3c0 10-5 17-16 17z" fill="#5cd06a"/><path d="M4 20L15 9" stroke="#1f5a33" stroke-width="2"/>',
  echo: '<circle cx="6" cy="12" r="3" fill="#c9cfe0"/><path d="M11 6a8 8 0 010 12M15 3a12 12 0 010 18" fill="none" stroke="#c9cfe0" stroke-width="2.2" stroke-linecap="round"/>',
  elite: '<path d="M12 2a8 8 0 00-8 8c0 3 2 5 3 6v4h10v-4c1-1 3-3 3-6a8 8 0 00-8-8z" fill="#e8e2d0" stroke="#181818"/><circle cx="9" cy="10" r="2" fill="#181818"/><circle cx="15" cy="10" r="2" fill="#181818"/><path d="M10 17v3M14 17v3" stroke="#181818" stroke-width="1.5"/>',
  parer: '<path d="M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z" fill="#9aa4b6"/><path d="M12 5l5 2v4c0 4-2.5 6-5 7.5z" fill="#e3e9f3"/><path d="M12 5v13.5" stroke="#6b7486" stroke-width="1.2"/>',
  potion: '<path d="M9 2h6v5l5 9a4 4 0 01-3.500 6h-9A4 4 0 014 16l5-9z" fill="#d6e2ff"/><path d="M7 13h10l2 4a3 3 0 01-2.600 4H7.600A3 3 0 015 17z" fill="#ff5d73"/><rect x="8" y="1.500" width="8" height="2.500" rx="1" fill="#8a5a2b"/>',
  or: '<circle cx="9" cy="14" r="6" fill="#ffcb52"/><circle cx="9" cy="14" r="3.600" fill="#e0a92e"/><circle cx="16" cy="9" r="5" fill="#ffdf8a"/><circle cx="16" cy="9" r="2.800" fill="#e0a92e"/>',
  pacte: '<path d="M12 2l9 10-9 10L3 12z" fill="#5b1630"/><path d="M12 6l5.500 6-5.500 6-5.500-6z" fill="#ff5d73"/><circle cx="12" cy="12" r="2.200" fill="#ffd23f"/>',
  meteore: '<path d="M21 2L11 9l-2 6 6-2z" fill="#ffd23f"/><path d="M20 6l-8 5 1 4 5-5z" fill="#ff8a3d"/><circle cx="8.500" cy="15.500" r="5.500" fill="#8a5a2b"/><circle cx="7" cy="14" r="1.500" fill="#5a3a1f"/><circle cx="10.500" cy="17.500" r="1.200" fill="#5a3a1f"/>',
  priere: '<path d="M12 2v20M5 8h14" stroke="#ffe9a0" stroke-width="3.500" stroke-linecap="round"/><path d="M4 3l2 2M20 3l-2 2M4 15l2-2M20 15l-2-2" stroke="#ffcb52" stroke-width="1.800" stroke-linecap="round"/>',
  pluie: '<path d="M6 2v13M12 5v14M18 2v13" stroke="#e8dcc0" stroke-width="1.800"/><path d="M3.500 13L6 18l2.500-5zM9.500 17l2.500 5 2.500-5zM15.500 13l2.500 5 2.500-5z" fill="#5cd06a"/>',
  fight: '<path d="M4 3l12 12M20 3L8 15" stroke="#e3e9f3" stroke-width="2.600" stroke-linecap="round"/><path d="M14 18l4-4M6 14l4 4" stroke="#c9973e" stroke-width="2.400" stroke-linecap="round"/><path d="M17 17l3 3M7 17l-3 3" stroke="#8a5a2b" stroke-width="2.800" stroke-linecap="round"/>',
  boss: '<path d="M4 3c0 5 2 7 4 8M20 3c0 5-2 7-4 8" stroke="#f1e4cc" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="12" cy="14" r="7.500" fill="#c9305a"/><path d="M8 12l3 1.500M16 12l-3 1.500" stroke="#ffe08a" stroke-width="1.800" stroke-linecap="round"/><path d="M8.500 17.500h7" stroke="#1a1020" stroke-width="2"/>',
  rest: '<path d="M4 20l16-4M4 16l16 4" stroke="#8a5a2b" stroke-width="2.5" stroke-linecap="round"/><path d="M12 3c3 4 5 6 5 9a5 5 0 01-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3 0-5 1-7z" fill="#ff8a3d"/>',
};
export type Art = keyof typeof ART | WeaponKey | CharmKey | Room;
const POWERS: Record<HeroKey, Art> = { bran: "armure", ysolde: "meteore", maelle: "priere", nolwenn: "pluie" };
export const powerArt = (h: HeroKey): Art => POWERS[h];

export function TowerArt({ k, size = 30 }: { k: Art; size?: number }) {
  const was = WEAPONS[k as WeaponKey]?.was,
    svg = ART[(was ?? k) as keyof typeof ART];
  return (
    <span aria-hidden="true" className={`tw-art ${was ? "tw-gold" : ""}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size} height={size} dangerouslySetInnerHTML={{ __html: svg }} />
    </span>
  );
}
/** The charm that changes a weapon, and what it becomes; the weapon a charm changes. */
export const recipeOf = (w: WeaponKey) => BECOMES.find(([from]) => from === w);
export const recipeFor = (p: CharmKey) => BECOMES.find(([, c]) => c === p);
