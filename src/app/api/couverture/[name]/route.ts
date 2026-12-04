import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { UPLOADS_ROOT } from "@/core/storage";

const CACHED = { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" };

/**
 * A cover's small copy (see core/storage/coverMini.ts): served from recos/mini/ if made already,
 * else made now from the original and kept. Public, like the originals under /uploads.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[\w.-]+\.webp$/.test(name) || name.includes("..")) return new Response("Introuvable", { status: 404 });
  const mini = path.join(UPLOADS_ROOT, "recos", "mini", name);
  try {
    return new Response(new Uint8Array(await readFile(mini)), { headers: CACHED });
  } catch {
    // Not made yet.
  }
  try {
    const original = await readFile(path.join(UPLOADS_ROOT, "recos", name));
    const data = await sharp(original).resize({ width: 320, height: 480, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    await mkdir(path.dirname(mini), { recursive: true });
    await writeFile(mini, data).catch(() => undefined);
    return new Response(new Uint8Array(data), { headers: CACHED });
  } catch {
    return new Response("Introuvable", { status: 404 });
  }
}
