import { now, still } from "./bricks";

/**
 * The door between two places. It shuts, the next place is built and handed to the graphics card behind it, and it only opens
 * on a picture that keeps its pace: what is heavy is never felt while walking. Its two leaves are moved by the browser alone
 * (village.css › vg-door): they glide even while the village is busy.
 */
const SHUT_MS = still ? 120 : 260,
  OPEN_MS = still ? 160 : 460;
/** Whatever the device, nobody waits longer than that once the place is built. */
const MOST_MS = 2500;
/** Pictures in a row without a hitch, whatever this device's own pace. */
const STEADY = 4;
const HITCH_MS = 70;

let el = null;
let state = "none";
let built = 0;
let steady = 0;
let opening = 0;

/** Between two places: nothing is touched, and the pace isn't judged. */
export const behindDoor = () => state == "shutting" || state == "shut";

/** Shuts it over the picture; `look`: the kind of door, `name`: where it leads. `then` once it is shut. Null: it was shut from the start. */
export function shutDoor(host, look, name, then = null) {
  clearTimeout(opening);
  el?.remove();
  el = document.createElement("div");
  el.className = "vg-door";
  el.dataset.look = look;
  el.setAttribute("role", "status");
  for (const side of ["l", "r"]) {
    const leaf = document.createElement("i");
    leaf.className = "vg-shutter vg-shutter-" + side;
    leaf.append(document.createElement("b"));
    el.append(leaf);
  }
  const plate = document.createElement("span");
  plate.textContent = name;
  el.append(plate);
  host.append(el);
  built = steady = 0;
  if (!then) return void ((el.dataset.shut = "1"), (state = "shut"));
  state = "shutting";
  // Laid out open first, so that it is seen shutting.
  void el.offsetWidth;
  el.dataset.shut = "1";
  const mine = el;
  setTimeout(() => {
    if (el != mine) return;
    state = "shut";
    then();
  }, SHUT_MS + 30);
}
/** The place behind it stands: from now on, its pictures count. */
export const builtBehind = () => ((built = now()), (steady = 0));
/** A picture was drawn behind it, so long after the one before. True when it has just opened. */
export function doorLife(gap, poor) {
  if (state != "shut" || !built) return false;
  steady = poor || gap < HITCH_MS ? steady + 1 : 0;
  if (steady < (poor ? 2 : STEADY) && now() - built < MOST_MS) return false;
  openDoor();
  return true;
}
export function openDoor() {
  if (!el || state == "opening") return;
  state = "opening";
  delete el.dataset.shut;
  const mine = el;
  opening = setTimeout(() => {
    mine.remove();
    if (el == mine) [el, state] = [null, "none"];
  }, OPEN_MS + 40);
}
/** Gone at once: the page is left. */
export function dropDoor() {
  clearTimeout(opening);
  el?.remove();
  [el, state] = [null, "none"];
}
