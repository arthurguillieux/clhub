import { handOver } from "./bricks";
import { space } from "./space";
import { welding, weldingGlow } from "./weld";

/**
 * The village by quarters: a house, its garden and what stands in it never move, so they are drawn together, in a few strokes.
 * One quarter is made again when something changes in it, and that one only. The pieces stay there, unseen, for whoever
 * points at one, and come back when they have to move (a house that rises, that is decorated, that stands on its head).
 */
const made = new Map();
let shown = [];
/** The one being put together, a little at a time: { k, name, seen, steps }. */
let doing = null;
const nameOf = (parts) => parts.map((g) => g.uuid + g.position.toArray().map((v) => v.toFixed(3))).join();
const see = (q, yes) => {
  for (const o of q.hidden) o.visible = yes;
};
/** The groups of which nothing is drawn any more: neither gone through nor placed again at each picture. */
let asleep = [];
const idle = () => {};
function sleep(quarters) {
  for (const g of new Set(Object.values(quarters).flat())) {
    let drawn = false;
    g.traverseVisible((o) => (drawn ||= !!o.geometry));
    if (drawn || asleep.includes(g)) continue;
    g.visible = false;
    g.updateMatrixWorld = idle;
    asleep.push(g);
  }
}
function wake() {
  for (const g of asleep) {
    g.visible = true;
    delete g.updateMatrixWorld;
  }
  asleep = [];
}
function show(q) {
  see(q, false);
  space.add(q.all);
  shown.push(q);
}
function forget(k, q, discard) {
  wake();
  if (shown.includes(q)) {
    see(q, true);
    space.remove(q.all);
    shown = shown.filter((o) => o != q);
  }
  discard(q.all);
  made.delete(k);
}

/** One step more; false when they all stand. `quarters`: the groups of each. */
export function joinOne(quarters, discard) {
  if (doing) {
    // Its pieces have changed in the meantime: it starts again.
    if (!quarters[doing.k] || nameOf(quarters[doing.k]) != doing.name) doing = null;
    else {
      const { done, value } = doing.steps.next();
      if (!done) return true;
      const { k, name, seen } = doing,
        q = { name, all: value.all, hidden: seen.filter((o) => !o.visible) };
      doing = null;
      // The pieces are still there for whoever needs their shape.
      handOver(q.all);
      made.set(k, q);
      space.add(q.all);
      shown.push(q);
      return true;
    }
  }
  let next = null;
  for (const [k, parts] of Object.entries(quarters)) {
    const name = nameOf(parts),
      had = made.get(k);
    if (had?.name == name) {
      if (!shown.includes(had)) show(had);
      continue;
    }
    if (had) forget(k, had, discard);
    next ??= [k, parts, name];
  }
  if (!next) return sleep(quarters), false;
  const [k, parts, name] = next,
    seen = [];
  for (const g of parts) g.traverseVisible((o) => (o.isMesh || o.isPoints) && seen.push(o));
  doing = { k, name, seen, steps: k == "glow" ? weldingGlow(parts) : welding(parts) };
  return true;
}
/** Each piece on its own again: something is about to move. */
export function takeApart() {
  doing = null;
  wake();
  for (const q of shown) {
    see(q, true);
    space.remove(q.all);
  }
  shown = [];
}
/** Forgets those that are no longer there, or all of them. */
export function clearQuarters(quarters, discard) {
  for (const [k, q] of [...made]) if (!quarters?.[k]) forget(k, q, discard);
}
