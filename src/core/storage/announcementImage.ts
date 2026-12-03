import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { saveUpload } from "./index";

/** A mail is read at most ~520 px wide: twice that for sharp screens. JPEG: every mail client shows it. */
const WIDTH = 1040;

/** The picture of an announcement (a screenshot of a new module…), stored under /uploads/annonces. */
export async function saveAnnouncementImage(data: Buffer): Promise<string> {
  const jpeg = await sharp(data).rotate().resize({ width: WIDTH, withoutEnlargement: true }).flatten({ background: "#08080d" }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return saveUpload("annonces", `${randomUUID()}.jpg`, jpeg);
}
