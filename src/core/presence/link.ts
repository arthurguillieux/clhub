"use client";

/**
 * This page's end of the line with the club (ears.ts): one for the whole page, open while it is in front of us. Where the
 * network lets no such line through, the same is asked for every few seconds instead.
 */
interface Hello {
  key: string;
  now: number;
  others: unknown;
  lines: unknown;
  spots: unknown;
  train: unknown;
  village: boolean;
}
const URL = "/api/direct";
/** Nothing heard for that long, though the club says « still here » every twenty seconds: the line is dead. */
const SILENT_MS = 45_000;
const HELLO_MS = 6000;
const ASKS_MS = { village: 4000, elsewhere: 15_000 };
/** How long without a line before another is tried, once one has failed to open. */
const TRIES_AGAIN_MS = 5 * 60_000;
const SINCE = "clhub-visite";

const hears = new Map<string, Set<(data: never) => void>>();
/** Told of these events, whichever way they come. What is returned stops it. */
export function onTold<T>(event: string, f: (data: T) => void): () => void {
  const all = hears.get(event) ?? new Set();
  hears.set(event, all.add(f));
  return () => void all.delete(f);
}
const told = (event: string, data: unknown) => hears.get(event)?.forEach((f) => f(data as never));

let users = 0;
let source: EventSource | null = null;
let key: string | null = null;
let heardAt = 0;
let failures = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let nobody = false;
let direct = false;
/** Is the line open? Otherwise what matters must still be asked for. */
export const isDirect = () => direct;

/** When this visit began, on the club's clock: a page loaded again is still the same visit. */
let since: string | null = null;
const began = () => {
  try {
    return (since ??= sessionStorage.getItem(SINCE));
  } catch {
    return since;
  }
};
function begin(now: number) {
  if (began()) return;
  since = String(now);
  try {
    sessionStorage.setItem(SINCE, since);
  } catch {} // no storage: it lasts as long as the page
}
const address = (once = false) => {
  const asked = new URLSearchParams();
  if (began()) asked.set("since", began()!);
  if (key) asked.set("key", key);
  if (once) asked.set("once", "1");
  return `${URL}?${asked}`;
};
function hello(h: Hello) {
  key = h.key;
  begin(h.now);
  told("hello", h);
  // Whoever takes me for gone learns again where I am.
  if (mine) void step();
}

const EVENTS = ["here", "beat", "voices", "line", "face", "unsaid", "spot", "train", "orgue", "plouf"];
function open() {
  clearTimeout(timer);
  source?.close();
  source = null;
  if (!users || nobody || document.hidden) return;
  const s = (source = new EventSource(address()));
  heardAt = Date.now();
  let greeted = false;
  const lost = () => {
    if (source !== s) return;
    s.close();
    source = null;
    direct = false;
    failures = greeted ? 0 : failures + 1;
    // Cut after having worked: again at once. Never opened: asked for instead (the club may also be restarting).
    if (greeted) timer = setTimeout(open, 500 + Math.random() * 1500);
    else void ask();
  };
  s.onerror = lost;
  s.addEventListener("hello", (e) => {
    greeted = direct = true;
    failures = 0;
    heardAt = Date.now();
    hello(JSON.parse((e as MessageEvent<string>).data) as Hello);
    watch();
  });
  s.addEventListener("still", () => (heardAt = Date.now()));
  for (const event of EVENTS)
    s.addEventListener(event, (e) => {
      heardAt = Date.now();
      told(event, JSON.parse((e as MessageEvent<string>).data));
    });
  const watch = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (source !== s) return;
      if (Date.now() - heardAt > SILENT_MS) lost();
      else watch();
    }, 10_000);
  };
  // Held back by something on the way: nothing comes, and no error either.
  timer = setTimeout(() => !greeted && lost(), HELLO_MS);
}

let triedAt = 0;
/** Without a line: the same « hello », now and then. */
async function ask() {
  clearTimeout(timer);
  if (!users || document.hidden) return;
  if (!triedAt) triedAt = Date.now();
  // The first failures are most often a restart: another try before long.
  if (Date.now() - triedAt > (failures < 4 ? 8000 : TRIES_AGAIN_MS)) {
    triedAt = 0;
    return open();
  }
  try {
    const res = await fetch(address(true), { cache: "no-store", signal: AbortSignal.timeout(5000) });
    // No account behind this page: no use asking again.
    if (res.status === 204) return void (nobody = true);
    if (res.ok) hello((await res.json()) as Hello);
  } catch {} // the next one will tell
  if (users && !source) timer = setTimeout(ask, mine ? ASKS_MS.village : ASKS_MS.elsewhere);
}

function seen() {
  if (!document.hidden) return void (source || open());
  clearTimeout(timer);
  source?.close();
  source = null;
  direct = false;
}
/** Keeps the line open as long as one of the page's parts wants it. */
export function link(): () => void {
  if (!users++) {
    document.addEventListener("visibilitychange", seen);
    open();
  }
  return () => {
    if (--users) return;
    document.removeEventListener("visibilitychange", seen);
    clearTimeout(timer);
    source?.close();
    source = null;
    direct = false;
  };
}

// ───────── Where my villager is ─────────

let mine: unknown = null;
let busy = false;
let late = false;
/** My villager is there now; null: I have left the village. One message at a time, the last one always goes. */
export function iAm(spot: unknown) {
  if (!spot && !mine) return;
  mine = spot;
  if (busy) late = true;
  else void step(!spot);
}
/** Said to the club from this page, with its key: what is played or done from moment to moment, too often for an action. False: it wasn't heard. */
export async function sayAs(url: string, what: object): Promise<boolean> {
  return (await askAs(url, what))?.ok ?? false;
}
/** The same, with what the club answers. Null: it wasn't heard. */
export async function askAs(url: string, what: object): Promise<Response | null> {
  if (!key) return null;
  try {
    return await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, ...what }) });
  } catch {
    return null;
  }
}
async function step(last = false) {
  if (!key) return; // said again once the club has answered
  busy = true;
  late = false;
  try {
    const res = await fetch("/api/village/ici", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, spot: mine }), keepalive: last });
    // Come into a scene: who is there.
    if (res.status === 200) told("spots", await res.json());
    // The club has restarted: a new line, a new key.
    if (res.status === 410) {
      key = null;
      if (direct) open();
    }
  } catch {} // the next step will tell
  busy = false;
  if (late) void step(!mine);
}
