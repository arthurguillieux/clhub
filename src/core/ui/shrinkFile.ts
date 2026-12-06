/** The longest side a photo keeps once in the browser: plenty for a screen, light enough for a server action. */
const MAX_SIDE = 1600;
/** Well under what a server action accepts (next.config.ts), whatever the phone's camera. */
const MAX_BYTES = 700_000;

async function decode(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // Some browsers show what <img> can decode but createImageBitmap can't (HEIC on Safari, say).
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * A phone photo made light: upright, 1600 px at most, JPEG on white. A picture that is already small
 * (or an animated GIF, or something the browser can't decode) goes through untouched — the server
 * still checks and resizes everything it keeps.
 */
export async function shrinkFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const image = await decode(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    if (scale === 1 && file.size <= MAX_BYTES) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    let quality = 0.86;
    let blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    while (blob && blob.size > MAX_BYTES && quality > 0.4) {
      quality -= 0.15;
      blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    }
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}
