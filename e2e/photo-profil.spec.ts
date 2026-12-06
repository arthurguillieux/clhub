import { test, expect } from "@playwright/test";
import sharp from "sharp";

/** A phone photo (several MB) must go through as a profile photo: it used to hit the 1 MB limit of server actions. */
test("a big phone photo becomes the profile photo", async ({ page }) => {
  // Noise doesn't compress: ~4 MB of JPEG, like a camera's.
  const raw = Buffer.alloc(3000 * 2250 * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (i * 2654435761) >>> 24;
  const big = await sharp(raw, { raw: { width: 3000, height: 2250, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
  expect(big.length).toBeGreaterThan(2_000_000);

  await page.goto("/membres/moi/modifier");
  await page.locator('input[name="avatar"]').setInputFiles({ name: "IMG_4521.jpg", mimeType: "image/jpeg", buffer: big });
  await expect(page.getByText("IMG_4521.jpg")).toBeVisible();
  // The field now holds the light copy.
  await expect.poll(() => page.locator('input[name="avatar"]').evaluate((i: HTMLInputElement) => i.files![0]!.size)).toBeLessThan(900_000);
  await page.getByRole("button", { name: "Mettre cette photo" }).click();
  await expect(page.getByText(/Oups|quelque chose/i)).toHaveCount(0);
  await page.goto("/membres/moi");
  await expect(page.locator('img[src*="/avatars/"], img[src*="avatars"]').first()).toBeVisible();
});
