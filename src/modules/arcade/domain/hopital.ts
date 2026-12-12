/**
 * Une journée à l'hôpital: a ward seen from above. Patients ring, the nurse walks to them, with what they need
 * fetched from the care station. The sooner the care, the more it is worth. Pure; y grows downwards.
 */
export const W = 480;
export const H = 640;
export const CORRIDOR = 240;
export const ROOM_H = 126;
/** Eight rooms, four on each side of the corridor: even ones on the left. */
export const ROOMS = Array.from({ length: 8 }, (_, i) => ({ left: i % 2 === 0, y: 6 + Math.floor(i / 2) * ROOM_H, x: i % 2 === 0 ? 0 : 290, w: 190 }));
export const STATION_Y = 512;
/** What the care station holds, then the coffee machine. */
export const STOCK = ["medicament", "perfusion", "eau", "pansement", "cafe"] as const;
export type Stock = (typeof STOCK)[number];
export type Item = Exclude<Stock, "cafe">;
export const stockX = (k: Stock) => 48 + STOCK.indexOf(k) * 96;

/** What a patient rings for: something from the station, or a hand (blood pressure, pillow). */
export const NEEDS = ["medicament", "perfusion", "eau", "pansement", "tension", "oreiller"] as const;
export type Need = (typeof NEEDS)[number];
export const itemFor = (n: Need): Item | null => (n === "tension" || n === "oreiller" ? null : n);

export const BAG = 2;
export const STRIKES = 3;
export const CARE_SECONDS = 0.9;
export const SPEED = 280;
export const COFFEE_SECONDS = 10;
export const COFFEE_REST = 25;

export interface Call {
  room: number;
  need: Need;
  left: number;
  patience: number;
  urgent: boolean;
  /** 0 to 1. */
  done: number;
}

export type Target = { type: "room"; room: number } | { type: "stock"; stock: Stock };

export interface Ward {
  t: number;
  nurse: { x: number; y: number };
  path: { x: number; y: number }[];
  target: Target | null;
  /** Where to go once the stock being fetched is in the bag: the last thing asked meanwhile. */
  next: Target | null;
  bag: Item[];
  calls: Call[];
  nextIn: number;
  strikes: number;
  score: number;
  cares: number;
  coffee: number;
  coffeeRest: number;
  /** A visitor standing in the corridor: whoever squeezes past is slowed down. */
  visitor: { y: number; left: number } | null;
  over: boolean;
}

export type Event =
  | { type: "call"; room: number; urgent: boolean }
  | { type: "care"; room: number; points: number }
  | { type: "missing"; room: number; item: Item }
  | { type: "unhappy"; room: number }
  | { type: "took"; stock: Stock };

export const newWard = (): Ward => ({ t: 0, nurse: { x: CORRIDOR, y: 490 }, path: [], target: null, next: null, bag: [], calls: [], nextIn: 0.8, strikes: 0, score: 0, cares: 0, coffee: 0, coffeeRest: 0, visitor: null, over: false });

// The curve: calm at first, then calls come closer together, more at once, with less patience.
export const intervalAt = (t: number) => 2.6 + 3 * Math.exp(-t / 140);
export const patienceAt = (t: number) => 12 + 14 * Math.exp(-t / 160);
export const crowdAt = (t: number) => (t < 20 ? 2 : t < 60 ? 3 : t < 120 ? 4 : t < 200 ? 5 : 6);
/** The shift's clock: it starts at 7 h, a quarter of an hour every five seconds. */
export const hourOf = (t: number) => {
  const minutes = 7 * 60 + Math.floor(t / 5) * 15;
  return `${Math.floor(minutes / 60) % 24} h ${String(minutes % 60).padStart(2, "0")}`;
};

export const bedside = (room: number) => ({ x: ROOMS[room]!.left ? 152 : 328, y: ROOMS[room]!.y + 96 });

/** Out into the corridor, along it, then in. */
function route(from: { x: number; y: number }, to: { x: number; y: number }) {
  if (Math.abs(from.y - to.y) < 2) return [to];
  return [{ x: CORRIDOR, y: from.y }, { x: CORRIDOR, y: to.y }, to];
}

const spotOf = (target: Target) => (target.type === "room" ? bedside(target.room) : { x: stockX(target.stock), y: STATION_Y + 14 });

export function go(w: Ward, target: Target): Ward {
  if (w.over) return w;
  const same = w.target && JSON.stringify(w.target) === JSON.stringify(target);
  // On the way to the stock cupboard, the nurse goes all the way: whatever is asked meanwhile waits for her turn.
  if (w.target?.type === "stock" && w.path.length) return same ? { ...w, next: null } : { ...w, next: target };
  return same ? w : { ...w, target, next: null, path: route(w.nurse, spotOf(target)) };
}

export const arrived = (w: Ward, room: number) => w.path.length === 0 && w.target?.type === "room" && w.target.room === room;

/** `holding`: the room a finger is resting on — care only moves forward while it is held. */
export function step(w: Ward, dt: number, holding: number | null, rand: () => number): { ward: Ward; events: Event[] } {
  if (w.over) return { ward: w, events: [] };
  const events: Event[] = [];
  const t = w.t + dt;
  let coffee = Math.max(0, w.coffee - dt);
  let coffeeRest = Math.max(0, w.coffeeRest - dt);
  let visitor = w.visitor && w.visitor.left > dt ? { ...w.visitor, left: w.visitor.left - dt } : null;
  if (!visitor && w.t > 45 && rand() < dt / 25) visitor = { y: 70 + rand() * 360, left: 7 };

  // Walking.
  const nurse = { ...w.nurse };
  const path = [...w.path];
  const squeezed = visitor && Math.abs(nurse.x - CORRIDOR) < 30 && Math.abs(nurse.y - visitor.y) < 34;
  let reach = SPEED * (coffee > 0 ? 1.45 : 1) * (squeezed ? 0.4 : 1) * dt;
  let bag = w.bag;
  let target = w.target;
  while (reach > 0 && path.length) {
    const next = path[0]!;
    const d = Math.hypot(next.x - nurse.x, next.y - nurse.y);
    if (d <= reach) {
      nurse.x = next.x;
      nurse.y = next.y;
      reach -= d;
      path.shift();
    } else {
      nurse.x += ((next.x - nurse.x) / d) * reach;
      nurse.y += ((next.y - nurse.y) / d) * reach;
      reach = 0;
    }
  }
  // At the station: take it (or drink it), once.
  if (!path.length && target?.type === "stock") {
    if (target.stock === "cafe") {
      if (coffeeRest === 0) {
        coffee = COFFEE_SECONDS;
        coffeeRest = COFFEE_REST;
        events.push({ type: "took", stock: "cafe" });
      }
    } else {
      bag = [...bag, target.stock].slice(-BAG);
      events.push({ type: "took", stock: target.stock });
    }
    target = null;
  }
  let next = w.next;
  if (!target && !path.length && next) {
    target = next;
    path.push(...route(nurse, spotOf(next)));
    next = null;
  }

  let { score, cares, strikes } = w;
  const here = !path.length && target?.type === "room" ? target.room : null;
  const calls: Call[] = [];
  for (const call of w.calls) {
    let c = call;
    const caring = here === c.room && holding === c.room;
    if (here === c.room) {
      const item = itemFor(c.need);
      if (item && !bag.includes(item)) {
        if (caring) events.push({ type: "missing", room: c.room, item });
        c = { ...c, left: c.left - dt };
      } else if (caring) {
        c = { ...c, done: c.done + dt / CARE_SECONDS };
        if (c.done >= 1) {
          if (item) bag = bag.filter((_, i) => i !== bag.indexOf(item));
          const points = (100 + Math.round((100 * c.left) / c.patience / 10) * 10) * (c.urgent ? 2 : 1);
          score += points;
          cares += 1;
          events.push({ type: "care", room: c.room, points });
          continue;
        }
      }
      // With the nurse at the bedside and everything needed, nobody loses patience.
    } else c = { ...c, left: c.left - dt };
    if (c.left <= 0) {
      strikes += 1;
      events.push({ type: "unhappy", room: c.room });
      continue;
    }
    calls.push(c);
  }

  let nextIn = w.nextIn - dt;
  if (nextIn <= 0 && calls.length < crowdAt(t)) {
    const busy = new Set(calls.map((c) => c.room));
    const free = ROOMS.map((_, i) => i).filter((i) => !busy.has(i));
    if (free.length) {
      const room = free[Math.floor(rand() * free.length)]!;
      const urgent = t > 35 && rand() < 0.15;
      const patience = patienceAt(t) * (urgent ? 0.65 : 1);
      calls.push({ room, need: NEEDS[Math.floor(rand() * NEEDS.length)]!, left: patience, patience, urgent, done: 0 });
      events.push({ type: "call", room, urgent });
    }
    nextIn = intervalAt(t);
  }

  return { ward: { t, nurse, path, target, next, bag, calls, nextIn, strikes, score, cares, coffee, coffeeRest, visitor, over: strikes >= STRIKES }, events };
}
