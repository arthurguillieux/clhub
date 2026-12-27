// `next build` with a key that stays the same from one version to the next, so that the names of the server actions
// do too: a page left open across a new version of the club can still save what was typed in it. Next also writes the
// key in what it builds, and the image is public: it is taken out here, in the same step, and the build fails if any
// of it is left. Nothing needs it afterwards (it only hides what an action declared inside a component captures, and
// the club has none: see docs/02-architecture.md › ADR-014).
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SECRET = "/run/secrets/actions_key";
const dist = process.env.E2E_DIST_DIR || ".next";
const key = (process.env.ACTIONS_KEY ?? (existsSync(SECRET) ? readFileSync(SECRET, "utf8") : "")).trim();
if (key && !(Buffer.from(key, "base64").length === 32 && /^[\w=]+$/.test(key))) throw new Error("The actions' key must be 32 bytes in base64, without « + » nor « / ».");
if (!key) console.warn("No key for the server actions: pages left open across this version won't be able to save.");

const env = { ...process.env, NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: key };
delete env.ACTIONS_KEY;
const { status } = spawnSync("pnpm build", { stdio: "inherit", shell: true, env });
if (status !== 0) process.exit(status ?? 1);

if (key) {
  rmSync(join(dist, "cache"), { recursive: true, force: true });
  const fresh = randomBytes(32).toString("base64");
  const all = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).filter((f) => !f.includes("node_modules"));
  let n = 0;
  for (const file of all) {
    const text = readFileSync(file, "latin1");
    if (!text.includes(key)) continue;
    writeFileSync(file, text.replaceAll(key, fresh), "latin1");
    n++;
  }
  // None at all: Next no longer writes it as it used to, and this should be looked at.
  if (!n || all.some((f) => readFileSync(f, "latin1").includes(key))) throw new Error("The actions' key could not be taken out of the build.");
  console.log(`The actions' key was taken out of ${n} files.`);
}
