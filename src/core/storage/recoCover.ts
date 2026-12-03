import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { saveUpload } from "./index";

const PICTURE_FORMATS = new Set(["jpeg", "png", "webp", "heif", "avif", "gif"]);

/**
 * A reco's cover — a poster, a book cover, an album sleeve, from a catalogue or a member's phone —
 * kept on the NAS: upright, 800 px at most, webp, metadata stripped. Null if it isn't a picture.
 */
export async function saveRecoCover(recoId: string, input: Buffer): Promise<string | null> {
  try {
    const { format, width, height } = await sharp(input, { limitInputPixels: 60_000_000 }).metadata();
    if (!format || !PICTURE_FORMATS.has(format)) return null;
    // A 1×1 placeholder (some catalogues answer one for a missing cover) is no cover.
    if ((width ?? 0) < 40 || (height ?? 0) < 40) return null;
    const data = await sharp(input, { limitInputPixels: 60_000_000 })
      .rotate()
      .resize({ width: 800, height: 800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
    return await saveUpload("recos", `${recoId}-${randomUUID()}.webp`, data);
  } catch {
    return null;
  }
}

/**
 * The main colour of a cover kept under /uploads (#rrggbb): a book's spine on the shelves takes
 * it. Null for anything else or a file gone.
 */
export async function coverColorOf(publicPath: string | null): Promise<string | null> {
  if (!publicPath || !/^\/uploads\/recos\/[\w.-]+$/.test(publicPath)) return null;
  try {
    const data = await readFile(path.join(process.cwd(), "public", publicPath));
    const { dominant } = await sharp(data).stats();
    return `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  } catch {
    return null;
  }
}
