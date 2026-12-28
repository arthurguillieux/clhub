/**
 * The portraits, once painted, stay on this device: painting one again takes a phone half a second. A new look is another
 * portrait; nothing here is needed, and whatever goes wrong they are only painted again.
 */
const SHELF = "clhub-portraits-1";
const MOST = 40;
const at = (key) => "/portraits/" + encodeURIComponent(key);
const shelf = () => (globalThis.caches ? caches.open(SHELF).catch(() => null) : Promise.resolve(null));

export async function putAway(key, canvas) {
  const kept = await shelf(),
    blob = kept && (await new Promise((done) => canvas.toBlob(done, "image/webp", 0.92)));
  if (!blob) return;
  try {
    const old = await kept.keys();
    for (const k of old.slice(0, Math.max(0, old.length - MOST))) await kept.delete(k);
    await kept.put(at(key), new Response(blob, { headers: { "x-eyes": JSON.stringify(canvas.eyes ?? null) } }));
  } catch {}
}
/** The canvas as it was, or nothing. */
export async function takeOut(key) {
  try {
    const found = await (await shelf())?.match(at(key));
    if (!found) return null;
    const picture = await createImageBitmap(await found.blob()),
      c = document.createElement("canvas");
    c.width = picture.width;
    c.height = picture.height;
    c.getContext("2d").drawImage(picture, 0, 0);
    picture.close();
    c.eyes = JSON.parse(found.headers.get("x-eyes")) ?? undefined;
    return c;
  } catch {
    return null;
  }
}
